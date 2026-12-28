# 可配置音频分析

普通插件、主题和原生歌词页的沙箱 SDK 共用以下接口，均需批准 `audio:spectrum`；歌词页无需打开普通插件面板。宿主检查主 frame、运行状态、可见性及已安装插件的实际授权，沙箱不能指定路径或伪造插件身份。

```js
const capabilities = await echo.audio.getAnalysisCapabilities();
const result = await echo.audio.analyze({
  trackId: currentTrackId,
  requestId: 'spectrum-configuration-2',
  config: {
    kind: 'spectrum', startSeconds: 12, durationSeconds: 0.2,
    fftSize: 4096, window: 'hann', smoothing: 0,
    channels: 'stereo', format: 'db', minFrequencyHz: 20, maxFrequencyHz: 20000
  }
});
// 使用 requestId、trackId 和完整 config 核对响应是否仍适用于当前显示。
// result.values[channel][frequency] 可自行对数分频、映射颜色与绘制。
await echo.audio.releaseAnalysis(); // 取消当前调用方尚未完成的分析
```

以下第一阶段文件接口与第二阶段播放输出接口使用独立配置。

原有 `getCanvasSpectrum`、`getCanvasProfile`、`getVisualization`、`getSpectrum` 和 `getSpectrogram` 的调用与返回格式保持原样。新参数仅适用于统一 `analyze` 接口。不支持的参数、组合或精度会拒绝，不会静默降级。每次请求携带独立配置，修改配置直接发起下一次请求；先等待前次结束或取消，再发送新配置。

## 能力及限制

能力响应公开参数的默认值、范围、枚举、组合限制、数据源、未支持项目和资源上限。源文件接口第一阶段：

- 当前本地歌曲（包括 CUE 分轨），单次指定区间最多 10 秒，可查询当前位置之前或之后；歌曲时长上限 4 小时。
- 默认重采样至 48000 Hz（第三阶段增加可选速率，见后文）；单声道或 L/R 双声道。使用现有 FFmpeg 原生解码，声道布局转换和重采样遵循所捆绑 FFmpeg 的默认行为；此处未对跨版本逐位一致作保证。
- 波形最多 8192 个时间格；FFT 大小 256、512、1024、2048、4096、8192、16384；时频谱最多 120 列。
- 全局最多 2 个并发请求，每个插件身份最多 1 个。每次最多 262144 个数值，响应上限 8 MiB；10 秒执行期限，受现有内存预算与播放保护调度限制。没有常驻结果缓存。
- 单次查询支持运行时更换参数；此源文件接口不提供实时订阅、整曲概览、增量传输、播放输出分析或网络源；采样率与对数频带聚合见第三阶段；播放输出订阅见第二阶段。True Peak、削波检测、峰值保持、LUFS、动态范围也未提供；不可将 Peak/RMS 当成这些测量。

单次查询没有固定更新频率，插件按前次完成速度安排请求。时频谱列数与时长决定列间距，不等同于宿主推送速率。并发超限返回 `analysis-busy` / `analysis-client-busy`；内存预算不可用返回 `analysis-resource-unavailable`，插件自行降低精度或停止。

## 数值和坐标

响应包含 `trackId`、`requestId`、完整 `config`、实际采样率、声道顺序、来源、单位、时间轴和频率轴。数据是 `values[channel][time * frequencyCount + frequency]`。波形仅有时间轴，min/max 每个时间格连续两个值；电平的 `valueOrder` 为 `peak,rms`。`frequenciesHz` 只在 FFT 类数据中存在。

`startSeconds` / `endSeconds` 是歌曲区间边界，CUE 从分轨起点计时。`analyzedAtMs` 为 worker 完成计算时的 Unix 毫秒时间，不是播放时钟。`timeSeconds`：波形为时间格第一个样本的位置；电平为整个测量区间起点；频谱和时频谱为 FFT 窗的右边界（不含该时刻样本）。FFT 窗覆盖此前 `fftSize / sampleRate` 秒；早期不足的样本补零。源文件精确 seek/重采样的样本对齐受 FFmpeg 限制。

- 波形：`signed` 选择每格第一个带符号样本，不做抗混叠滤波，不能当连续 PCM 重建；`min-max` 对每格所有样本取带符号极值；`peak` 为绝对值最大值；`rms` 为平方平均的平方根。各格按 `floor(sampleIndex * points / requestedSamples)` 分配，空格不返回；`timeSeconds` 是实际返回格的坐标。
- 电平：在已解码区间内对每个声道独立计算采样 Peak 和 RMS；单位为线性振幅，满刻度参考值 1，无平滑、保持或衰减。不截断超过 1 的有限振幅，不是 True Peak 或响度。
- FFT：周期 Blackman（系数 .42/.5/.08）、周期 Hann 或矩形窗；前向 FFT 幅度为 `hypot(real, imag) / fftSize`，不补偿窗增益，不对正频率乘 2。因此矩形窗的幅度 1、正好落点的正弦在对应单边频点输出幅度 .5。返回 0 到 N/2-1 的原始等距频点，不含 Nyquist 点，不聚合。
- 平滑：`m = smoothing * previous + (1-smoothing) * current`，每次请求从零开始，仅随本次实际 FFT 列推进；0 关闭。单次频谱只分析区间末尾一个窗，平滑非零也从零起步；重复请求不会继承上次平滑状态。
- `amplitude` 返回上述幅度；`power` 为其平方；`db` 为 `20*log10(amplitude)`，零及更低值统一设为 -160，保持所有输出有限。未应用 byte 映射的 dB 不受 `minDb/maxDb` 裁切。
- `byte` 为 `floor(255 * (db - minDb)/(maxDb-minDb))` 后限制在 0..255。`minDb/maxDb` 仅控制 byte 映射。没有自动归一化和显示平滑。
- 时频谱在 `floor((column+1)*requestedSamples/frames)` 处分析，等距列并列明实际窗右边界。只保留截止已解码时刻完成的列，末尾缺失部分不补成完整结果。时间列间距与 FFT 长度共同决定实际重叠；第三阶段可通过 hopSamples 配置帧间距。

所有新数据来自源文件、DSP 前，不受音量、ReplayGain、EQ、输出设备或播放后端影响。它们不是实际播放输出的测量；暂停或 seek 不改变相同文件和配置的计算，切歌则撤销当前分析。本地格式是否可解码由随应用提供的 FFmpeg 决定，解码失败有明确错误。

## 状态和生命周期

`ready` 表示请求区间已读取；`partial` / `end-of-file` 表示源文件或 CUE 尾端提前结束；`unavailable` / `empty-range` 表示没有解码到样本。时频谱可能在极短剩余区间内没有完整列，状态仍能说明缺失。`endSeconds` 总是实际读取边界。

第一阶段源文件接口无订阅或持久会话，也不返回任务准备中的假数值。Promise 未完成即计算中；释放当前调用方、宿主窗口隐藏/最小化、runtime 失活、切歌、内存压力或执行超时会取消分析并释放 worker。失活检查最多延迟 250 ms；取消和完成竞争时，回包再次核对当前歌曲与授权。失败拒绝 Promise，错误使用可识别代码：

`analysis-invalid-request`、`analysis-unsupported-parameter:<name>`、`analysis-unsupported-config`、`analysis-response-limit`、`analysis-current-track-required`、`analysis-range-unavailable`、`analysis-local-track-required`、`analysis-duration-limit`、`analysis-permission-denied`、`analysis-resource-unavailable`、`analysis-client-busy`、`analysis-busy`、`analysis-cancelled`、`analysis-stale-result`、`analysis-timeout`、`analysis-cue-unavailable`、`analysis-invalid-pcm`、`canvas-decode-failed`、`analysis-worker-failed`、`analysis-worker-exited`。

旧的 `audio:canvas` 授权不自动授予新接口；需要按现有权限流程批准 `audio:spectrum`。

统一接口不自动接受降级；显式替代配置协商见第三阶段；插件查询能力后自行选择一份精确配置。原生歌词页也可通过 `window.echo.workshop.audioAnalysis` 使用同一类型化权限链路；此入口不暴露解码对象或文件系统。

## 第二阶段：实时播放输出

`getAnalysisCapabilities().playbackOutput` 公开独立的原生输出能力。`analyze()` 仍是第一阶段的源文件查询，新输出接口复用 native 已存在的 DSP 后遥测，适用于实际提供该遥测的本地或网络 PCM 播放后端。它不启动 FFmpeg、文件重读、额外 FFT、PCM 管线或设备采集。不提供遥测的后端、DSD/直通或旧 host 不会用源文件或估算输出替代。

```js
const subscription = await echo.audio.subscribeAnalysis(
  { intervalMs: 100, waveformSamples: 512, spectrum: true, levels: true },
  async frame => {
    if (frame.status !== 'ready') return; // pending / paused / unavailable / stale
    // 使用 trackId、playbackGeneration、timelineRevision、sequence 识别换歌、seek 与重复帧。
    draw(frame); // 返回 Promise 时，等待处理完成再获取下一帧。
  },
  error => { console.error(error.message); } // 包括失活、租约过期与权限撤销。
);
// 配置修改：先释放，再用新的精确配置建立订阅。
await subscription.unsubscribe();
```

返回句柄包含实际 `config`、`subscriptionId`、`expiresAfterMs` 和 `unsubscribe()`。`getOutputAnalysis(options)` 是当前输出快照读取，不启动采样；至少一份订阅启用遥测且收到新帧后才能有新鲜数据，否则返回 pending。原生歌词运行时使用相同 SDK，单独建立订阅即可，不需要打开普通插件面板。无 UI 文案或额外面板。

宿主最多四份订阅，每个已验证插件身份一份；更新间隔必须是 100～1000 ms 的整数，不接受隐式降级。选项只允许 `intervalMs`、`waveformSamples`（0～2048）、`spectrum`、`levels`，至少选择一项数据。过大数据量或未知选项直接拒绝。取消后重新建立订阅即可调整配置。

### 固定原生语义

- 波形为最近最多 2048 个带符号单声道样本，保留有限振幅，单位线性幅度；截取最后 N 点，不插值、不变更采样率。实际分析采样率由 native 返回；native 的抽取倍数为 `max(1, floor(processingRate/48000))`，不保证恰好 48 kHz。它是离散观察窗，帧间可能重叠或遗漏，`continuous:false`，不能当连续音频流或重建播放 PCM。
- 频谱只返回 native 的 128 个原始对数频率探针，`rawFft:false`。频率为 `40 * (maxHz/40)^(i/127)`，`maxHz=max(40,min(18000,effectiveSampleRate*.45))`。native 2048 点对称 Hann 窗、窗增益归一化的 Goertzel 幅度，映射 -72～-8 dB 到 0～1 后取 1.25 次幂，上升系数 .55、下降系数 .2 的平滑。返回单位是 `native-shaped-unit`，**不是 dB、线性幅度或功率**。此阶段不可调整窗、平滑、频率范围或 FFT 大小，也不会把旧的 32 频带映射充当 128 探针。
- 电平为 native 输出顺序的独立声道 Peak/RMS，最多 32 声道，参考值 1、单位 dBFS，native 固定最低 -60 dB；测量窗由原生报告间隔决定，不能用此 API 改动。不是 True Peak、响度或声学设备回采。
- 处理位置为 `native-meter-post-dsp`，受当前实际启用的 ReplayGain、EQ 等 native DSP 影响。软件/硬件音量、最终设备路径及后续处理由后端决定，`volumeEffect:'backend-dependent'`；该接口不声称测得扬声器最终输出。

### 时效、背压和释放

`receivedAtMs` 是主进程收到具有新 native 电平对象的状态事件的时间，`readAtMs` 是读取时间，`ageMs` 是两者差；不是声卡呈现时刻或精确 PCM 样本时间。`positionSeconds` 来自同一宿主状态观察，不能据此作采样级同步。500 ms 未更新的帧为 stale，数据字段为空，不刷新时间戳冒充新帧。没有收到原生新帧时为 pending；暂停返回 paused，数据为空。不同歌曲或播放代次的旧数据不可复用，宿主发出 `playback-discontinuity`（含 seek）时递增 `timelineRevision` 并等待新 native 帧。

传输采用 pull lease：SDK 始终最多一份未完成读取，等宿主响应和插件回调都完成后再等待 `intervalMs` 获取最新帧。没有推送队列、整段历史、补帧或逐订阅 PCM 副本。相同序号表示 native 尚无新帧；订阅速度不保证原生采样速度，也不会提高 native 的默认遥测频率。插件可自行用这些数值绘制频谱或时频图；需要历史列时应自行设置有限窗口。

每份租约 3 秒无读取即过期。回调过慢、沙箱卸载或渲染器停止后，不保留后台分析。主动取消立即释放；窗口隐藏/最小化、runtime 失活、批准版本变化、权限撤销及内存压力最多在 250 ms 巡检内释放。旧租约的读取返回 `analysis-subscription-expired`；过快读取返回 `analysis-rate-limited`。到期或错误由 SDK `onError` 回调报告，插件决定是否重新订阅，不自动重试。SDK 卸载时停止定时器和后续读取，宿主租约最长 3 秒后释放。

只在订阅建立时验证插件包；每帧只检查已验证版本与批准状态，不读取、哈希或缓存插件资源。宿主只保留至多四份小配置、一个最新状态引用和一个原生帧引用；最后订阅释放时移除状态/跳转监听、定时器、引用与遥测需求。系统低负载/低配设置、内存压力及现有 producer 预算优先，不为可视化抢占播放。

## 第三阶段：文件分析精度与显式协商

第三阶段仅扩展源文件 `analyze`；第二阶段播放输出的固定 native 观测语义保持原样。完整缺口见 [原始请求实现对照](audio-analysis-coverage.md)。能力版本为 3。

### 采样率、频带和帧间距

- `sampleRate` 支持 8000、16000、22050、24000、44100、48000、96000 Hz，默认仍 48000。FFmpeg 实际按此速率流式解码，返回 `sampleRate`、时间坐标和频率坐标都使用所选值；不只修改标签。固定现有 FFmpeg 重采样默认算法，不增加算法选择。区间至少覆盖所选速率下的一个样本；最高频率不能超过 Nyquist。省略 `maxFrequencyHz` 时默认 `min(24000, sampleRate/2)`，明确提供且超出范围则拒绝。
- `frequencyBands:0` 保持旧的原始等距 FFT 频点。大于 0 时选择 1～512 个频带，`frequencyScale` 可选 `linear` 或 `log`，后者要求 `minFrequencyHz>0`。输出 `frequencyLayout` 区分 `raw-fft`、`linear-bands`、`log-bands`，非频谱数据为 `none`；`frequencyRangesHz` 给出聚合频带的边界，原始频点返回空边界数组。
- 线性频带等 Hz 宽度，对数频带等频率比宽度。内部边界采用左闭右开，最终频带包括可返回的最大频点，Nyquist 点仍不返回。空频带会拒绝为 `analysis-empty-frequency-band`，不拿伪造的零值或邻近频点补齐。
- `aggregation:'max'` 对每带取原始平滑幅度最大值；`mean-power` 先对幅度平方求平均，再开方得到该带幅度。之后按既有规则输出 amplitude、power、db 或 byte。它们不是 FFT 原始频点，也不是频率带积分能量。`frequenciesHz` 为每带的线性中点或几何中点；精确分组依 `frequencyRangesHz` 和原始频点坐标判断。
- `hopSamples:0` 保持旧的按 `frames` 等分区间。显式非零只用于时频谱，窗右边界为第 hop、2*hop…个样本；列数为 `floor(requestedSamples/hopSamples)`，并回填到实际 `config.frames`。若同时明确提供 `frames`，必须与该值一致，否则 `analysis-conflicting-time-config`。末尾不足一个 hop 的剩余样本不新增时间列；每列仍按自己的窗右边界定位。
- 相邻分析窗重叠样本数为 `fftSize-hopSamples`；小于零表示相邻窗有间隔。前三阶段都只使用本次查询范围内的样本，开头窗不足时补零，不向区间前偷偷增加读取。

原有单次 10 秒、120 列、262144 数值、2 个并发、10 秒执行期限、内存压力取消继续有效。另设 `maximumFftPointsPerRequest:524288`，按 `fftSize * 实际列数 * 声道数` 计，防止只缩小返回矩阵却把 FFT 工作量放大。波形/电平请求不再为未使用的 FFT 分配窗、实虚部和幅度数组；没有新增缓存或整段 PCM 驻留。

### 插件主动列出可接受的配置

```js
const goal = { trackId: currentTrackId, requestId: 'matrix-3', config: {
  kind: 'spectrogram', durationSeconds: 2, sampleRate: 48000,
  fftSize: 8192, frames: 100, channels: 'stereo', frequencyBands: 128
}};
const decision = await echo.audio.negotiateAnalysis(goal, [
  { ...goal.config, fftSize: 4096, frames: 30, channels: 'mono' },
  { ...goal.config, fftSize: 2048, frames: 30, channels: 'mono' }
]);
if (decision.supported) {
  // 先检查 candidateIndex / changedParameters，再由插件决定是否真正执行。
  const result = await echo.audio.analyze({ ...goal, config: decision.config });
}
```

宿主按原配置、再按最多 8 个替代配置的声明顺序，返回第一份支持的完整配置：`supported:true`、`candidateIndex`（0 为原配置）、`config` 和 `changedParameters`。替代配置是完整候选，不隐式继承原配置；可像示例一样由插件显式展开。没有可用候选时返回 `supported:false` 与按顺序排列的 `reasons`。超过数量或替代项不是数组时拒绝 `analysis-invalid-alternatives`。

协商只做有界校验，不读媒体、开 worker、预留资源或执行计算。协商通过不等于当前歌曲/来源或当前资源已可用，真正分析时仍检查权限、当前歌曲、文件、并发与内存预算。`analyze()` 不接受自动降级；必须使用插件自己决定执行的配置。无额外解码尝试、后台重试或平行缓存。

## 第四阶段：整曲概览与按需分块

能力版本为 4，`tasks` 提供本阶段的独立上限；旧 `analyze` 的 10 秒上限不变。

```js
const overview = await echo.audio.getWaveformOverview({
  trackId: currentTrackId, requestId: 'overview', points: 2048,
  channels: 'mono', waveform: 'min-max', sampleRate: 8000
});
const task = await echo.audio.openAnalysisTask({
  trackId: currentTrackId, requestId: 'long-spectrum', startSeconds: 0,
  endSeconds: 120, chunkSeconds: 5,
  config: { kind: 'spectrogram', sampleRate: 24000, fftSize: 1024, frames: 30 }
});
try {
  for (;;) {
    const chunk = await echo.audio.readAnalysisTask(task.taskId);
    renderChunk(chunk.result); // 调用方自己限制图表历史，不累计整曲矩阵。
    if (chunk.done) break; // 最后一块自动释放任务。
  }
} finally {
  await echo.audio.releaseAnalysis(); // 释放当前插件尚存的任务、查询和实时订阅。
}
```

`getWaveformOverview` 对当前本地歌曲（含 CUE）的全长流式解码、固定桶归并，只返回普通分析结果。支持 mono/stereo、min-max/peak/rms，默认 2048 点，最多 8192 点；采样率仅 8000/16000/24000，默认 8000 Hz。它是重采样后的概览，不能代表源采样率峰值或 True Peak。没有整曲 PCM、结果缓存或磁盘写入；最长歌曲 4 小时，执行期限 30 秒，超时明确失败，不后台续跑。调用 `releaseAnalysis` 可以等待取消当前概览。

`openAnalysisTask` 只登记当前歌曲的一份小配置，不启动解码。默认范围是全曲，`chunkSeconds` 默认 5、允许 1～10；`config` 不得再指定 startSeconds/durationSeconds。起点保持原值，区间长度与块长向下量化到所选采样率的整样本，描述符返回实际 endSeconds/chunkSeconds/totalChunks。每次 `readAnalysisTask` 只分析下一块，返回 index、result、nextStartSeconds、completedSeconds 和 done；不预读、不重试、不缓存历史块。一个任务同时只允许一个读取，重复读取返回 `analysis-task-busy`。每块继承普通查询的数值、FFT 工作量、执行期限和并发预算；尾块也在打开任务时校验，帧间距或显式列数与尾块不兼容时直接拒绝。

跨块为 `continuity:'independent-windows'`：FFT 窗、平滑与波形归并每块重新开始，块首不足窗长仍补零；hopSamples 相位从每块起点开始，不声称是连续 STFT。result 的 requestId 为宿主任务 ID 加块序号，原始调用标识保留在任务描述符；每块具有自己完整的实际 config 和绝对时间轴。文件提前结束时返回 partial/unavailable 并完成任务，不重复读取尾部。

任务最多全局 4 份、每客户端 1 份，15 秒无读取或创建后 10 分钟到期。`cancelAnalysisTask(taskId)` 取消指定任务；进行中的读取会拒绝，取消调用等待其 worker 与解码子进程退出后才完成。完成或取消后 taskId 失效，再次访问返回 `analysis-task-unavailable`。`releaseAnalysis` 是当前客户端的批量释放；其他插件不受影响。窗口隐藏、runtime 失活、批准版本/权限变化、切歌/路径变化、内存压力在 250 ms 巡检内触发同样清理；不因暂停或 seek 改变源文件区间任务。沙箱卸载后不再拉取，空闲任务最长 15 秒后释放。

解码沿用低优先级单线程 FFmpeg 和现有后台 producer broker；概览与块查询共享最多两个分析槽、每客户端一个执行槽。每份执行任务预留 64 MiB **估算预算**，worker JS old-generation 上限 32 MiB；不是跨进程 RSS 硬保证。FFmpeg 管道按流背压，worker 仅持有当前管道块、有限 FFT/归并数组和一个有界返回值，主进程只持有任务游标与当前结果，不复制 PCM。取消先终止所属解码器，250 ms 未退出升级 SIGKILL，并等 close；宿主仍有 1 秒 worker 退出保险。没有改动 native 播放回调、设备、DSP 或队列推进。低内存压力下拒绝/取消后台分析，不能让任务削弱播放保护。

## 第五阶段：播放输出原始 FFT 与独立声道波形

能力版本为 5。新增 `outputAnalysis` 能力组和独立订阅接口；旧 `getOutputAnalysis` / `subscribeAnalysis` 仍返回固定探针与旧单声道波形，字段及默认行为不变。`negotiateAnalysis` 仍只协商文件分析，不会替新输出接口改参数。

```js
const subscription = await echo.audio.subscribeOutputAnalysis({
  intervalMs: 100, channels: 'stereo', waveformSamples: 1024,
  spectrum: true, fftSize: 4096, window: 'hann', smoothing: 0,
  format: 'amplitude', minFrequencyHz: 0, maxFrequencyHz: null
}, frame => {
  if (frame.status === 'ready') renderOutput(frame);
}, error => stopOutput(error));
// 结束时等待 native 客户端、历史和宿主监听释放。
await subscription.unsubscribe();
```

只有 native PCM 输出 meter 可提供数据；不使用文件分析或主进程估计补齐。采样位置为现有 meter 的 DSP 后位置，受实际启用的 ReplayGain/EQ 等处理影响；音量影响仍取决于后端。不是扬声器回采、输出设备最后一级测量或连续 PCM 流。

### 可配置范围与数值定义

- `fftSize`：256/512/1024/2048/4096/8192/16384，默认 2048。`window`：对称 Hann（默认）、Blackman、rectangular。FFT 在 native RPC 控制线程按需执行，播放回调不计算 FFT。
- `channels`：mono（默认）或 stereo。当前只支持单声道/双声道源布局；mono 对真实双声道作 `(L+R)/2`，可发生相位抵消；stereo 不把单声道复制为左右声道。其他布局明确返回 `output-channel-layout-unsupported`。`channelOrder` 为 mono 或 output-0/output-1，即 native meter 的声道顺序，不猜测其他布局的扬声器标签。
- `waveformSamples`：0～2048，默认 256；返回每声道独立的最新带符号样本，线性振幅，不钳制到 ±1、不归一化、不插值。0 关闭波形；`spectrum:false` 关闭 FFT，至少选择一种数据。
- 采样率固定为实际 native 处理速率，无额外重采样或抽取；`sampleRate` 返回实际值，不接受采样率参数。缓冲不足时返回 pending/window-warming，不补零冒充完整观测窗。最多保留每声道 16384 样本，因此高采样率下可观测时间更短。
- `minFrequencyHz` 默认 0；`maxFrequencyHz:null`（默认）表示实际 Nyquist。显式上限超出当前 Nyquist、区间不成立或没有原始频点，返回 unavailable/analysis-frequency-range-unavailable。频率轴为 `k*sampleRate/fftSize`，包含符合区间的 DC，排除 Nyquist；不作频带聚合，`rawFft:true`、`layout:'raw-fft'`。
- FFT 按窗系数总和校正，正频率幅度 `2*abs(X[k])/sum(window)`，DC 使用 `abs(X[0])/sum(window)`。`format:'amplitude'`（默认）返回线性幅度，power 为幅度平方，db 为 `20*log10(max(amplitude,1e-8))`，最低 -160 dBFS；不对较大值作上限映射。这里的数值归一化与文件分析的既有算法分别定义，不能假设两接口逐值相同。当前没有 byte/dB 映射范围、重采样或对数频带选项。
- `smoothing` 为 0～0.99，默认 0：`smoothed = weight*previous + (1-weight)*amplitude`，初值为 0，作用于幅度转换格式之前。仅在客户端读取新的 native 窗口时更新；重复序号复用同一计算结果，不重复推进平滑，不补算遗漏帧。取消并重新订阅可换配置，客户端之间 FFT/平滑独立。

### 时效、释放与播放保护

`intervalMs` 为 100～1000 的整数，默认 100。SDK 一次只保留一个读取，等待回调完成后才安排下一次；不提高原有 native meter 报告频率。最多两个新增输出订阅，每个已验证身份一个；原有固定探针订阅保持自己的上限。每个新订阅最多一份 FFT 平滑历史和最新结果，没有历史队列；`readOutputAnalysis(id)` / `unsubscribeOutputAnalysis(id)` 是同一租约的手动接口。

`sequence` 来自 native 窗口发布序号，`nativeGeneration` 是 meter 代次；`windowEndFrame` 是本次采集 epoch 中已观察的处理帧数，不是歌曲绝对位置。波形的第 i 点位于 `windowEndFrame-waveform.samples+i`；FFT 使用窗口末尾 fftSize 点。`ageMs` 由 native 单调时钟测量；超过 500 ms 返回 stale，尚无窗口返回 pending。外层 positionSeconds/playbackGeneration 来自宿主状态观察，不保证设备呈现时刻或采样级歌曲对齐。帧间可能重叠或遗漏，`continuous:false`。

暂停只返回 paused，不携带暂停前的数据；保持读取可保留租约。seek、切歌及其他 playback-discontinuity 会取消新增输出订阅，等待当前读取完成后释放 native 客户端；SDK 报 `analysis-subscription-expired`，调用方按需要重新订阅，不自动重试。宿主/桥重启同样使租约失效。没有读取超过 3 秒、隐藏、runtime 失活、批准版本/权限变化、内存压力或低负载设置关闭遥测，都会停止/释放。主动 unsubscribe 会等待当前读取及 native close 完成；`releaseAnalysis` 同时释放当前客户端的新旧订阅及文件任务。沙箱卸载会停止 SDK 拉取，宿主租约最长约 3 秒后清理。

播放回调只在新增订阅存在时向固定双声道环写入，并在原有 meter 报告点发布固定容量邮箱；无 FFT、动态分配、锁等待或重试。邮箱不排队增长，忙时丢弃报告、后续覆盖旧报告。采样/邮箱/最新窗口固定约 640 KiB/native meter，属于 meter 生命周期工作集；最后订阅关闭后停止采样并释放两份客户端平滑/结果，固定工作区随 meter 销毁。FFT 临时空间与返回矩阵也受 fftSize、两个声道和两个租约约束；每帧最多 20480 个数值（双声道 FFT+波形）、1 MiB 传输预算。PCM 环和原始窗口始终留在 native，main 只传请求配置与需要的数值结果，不保留 PCM 或额外结果缓存。现有内存压力 producer 与播放保护未削弱；没有设备、DSP、EOF、队列改动。

## 第六阶段：True Peak、削波、峰值保持与响度

能力版本为 6，新增 `measurements` 能力组，与旧电平/FFT 接口分别查询和订阅。现有一秒 K 加权 DSP 对比读数不被改名为 LUFS，限幅器检测值也不作为本接口的处理后输出读数。测量定义参考 [ITU-R BS.1770-5](https://www.itu.int/rec/R-REC-BS.1770-5-202311-I/) 和 [EBU 的响度窗口定义](https://tech.ebu.ch/loudness/)；此版本没有完成标准测试素材全集或计量认证，能力标记 `certified:false`。

```js
const sub = await echo.audio.subscribeMeasurements({
  intervalMs: 100, truePeak: true, clipping: true,
  peakHoldMs: 1000, peakDecayDbPerSecond: 20,
  loudness: true, integrated: true, maxIntegratedSeconds: 3600
}, async frame => {
  if (frame.status === 'ready') drawMeters(frame);
  // 如需重置，可在此时调用：读取已完成，下一次读取尚未开始。
  if (resetRequested) {
    resetRequested = false;
    await echo.audio.resetMeasurements(sub.subscriptionId);
  }
}, error => stopMeters(error));
await sub.unsubscribe();
```

手动接口为 `readMeasurements(id)`、`resetMeasurements(id)`、`unsubscribeMeasurements(id)`；不应与 SDK 自动读取同时自行拉取。重置只影响当前已验证客户端的租约，清空该客户端的累计削波、保持值和响度积分，不影响其他客户端；与读取/其他重置并发会返回 `analysis-read-busy`，不静默重试。取消会等待正在进行的读取/重置与 native close 完成；`releaseAnalysis` 同时释放该身份的新旧分析租约和文件任务。

### 来源与测量定义

仅采集现有 native meter 的 DSP 后 PCM，支持真实 mono/stereo，8000～384000 Hz 且采样率能被 10 整除。声道顺序为 output-0/output-1，不复制单声道、不猜测其他扬声器布局。其他格式返回 `measurement-format-unsupported`。采样率为实际处理速率，不额外重采样；软件/设备音量作用依后端决定，非 DAC 回采，也不能确认硬件是否已削波。没有改变限幅、DSP 参数或用户媒体文件。

PCM 以 float32 观察精度采集；削波阈值针对这些观察样本，不反推更高精度内部计算或设备转换后的状态。每个有效块为 1024 帧。`samplePeakDbFS`、`rmsDbFS` 是最新完整块的真实声道数值，幅度参考 1，有限下限 -160 dBFS。`peakWindowFrames` 返回 1024；`ageMs` 为 native 单调时钟上的块采集时效。慢读取会错过瞬时块，但累计计数、保持值和响度仍在 native 连续更新，不靠轮询样本拼凑完整性。

- **True Peak**：worker 运行独立只读 49-tap Hann-windowed-sinc polyphase 重建估计器，低于 96 kHz 使用 4 倍、低于 192 kHz 使用 2 倍、其他为 1 倍。保留滤波历史，取原始采样峰与重建点绝对值的最大值；1 倍时为采样峰估计。返回 `truePeakDbTP`、`maximumTruePeakDbTP`（本次测量最大值）、`truePeakOversampleFactor` 和当前块 `truePeakOver`（>0 dBTP）。这是插样间峰值估计，不能承诺任意频率/采样率的零误差或 Annex 2 指定滤波器的逐值一致。初始滤波历史为零；第一个测量块用于预热，TP 字段在后续块可用，最大值包含起始块的估计。滤波延迟约 `24/factor` 个源样本；没有延迟音频或回填末尾滤波尾部，不声称整首文件离线最终值。
- **削波**：`sampleClipped` 表示最新块存在 `abs(sample)>=1`，`clippedSamples` 为当前客户端从有效测量开始累计的超限样本数，`clippedSinceReset` 为累计状态；不同声道分别计数。`truePeakOver` 是重建超限，不能当作原始采样削波次数，也不能据此推断源文件已被有损削顶或硬件发生削波。`clipping:false` 时对应字段为 null。
- **峰值保持**：保持对象为采样峰 dBFS，非 True Peak。`peakHoldMs` 允许 0～5000 的整数，默认 1000；更高峰重置保持期，保持期结束后按 `peakDecayDbPerSecond`（0～60，默认 20）下降，不低于当前块峰。0 衰减表示保留最大值直到重置。时间按已观察 PCM 帧计算，按 1024 帧块量化，不按 UI/墙钟推进。
- **响度**：worker 使用 BS.1770 K 加权和 mono/stereo 声道能量求和（立体声不除以二），参考偏置 -0.691。`momentaryLufs` 为最近完整 400 ms、`shortTermLufs` 为 3 秒能量窗口；分别由 4/30 个 100 ms 桶组成，不加门控。窗口不足时对应 ready=false、数值 null；完整数字静音的 -∞ 同样以 null 表示，此时 ready=true。
- **综合响度**：400 ms 窗口每 100 ms 推进，先用 -70 LUFS 绝对门控，求绝对门控后的平均能量，再用该均值低 10 LU 的相对门控计算 `integratedLufs`。只保存标量能量，不保存 PCM。`integratedStatus` 区分 warming、below-gate、ready、disabled、limit-reached。本接口测量的是订阅/重置后的已观察区间，不自动等于整曲响度；重置积分不破坏其他客户端或共享连续滤波状态。`maxIntegratedSeconds` 为 1～3600 的整数，默认 3600；超过时综合值为 null/limit-reached，其他测量继续，不偷偷丢弃旧记录后仍称完整积分。`integrated:true` 要求 `loudness:true`。LRA 见第七阶段；尚未提供其他动态范围指标。

### 连续性、取消与内存边界

最多两份新测量租约，每身份一份；与第五阶段 FFT 租约分别计数。SDK 每份最多一个未完成读取，等待回调后再读取；intervalMs 允许 100～1000 的整数。新租约/重置跳过可能跨越控制操作的采集块，从随后完整块开始，起点最多有约 2048 帧的对齐等待；`observedFrames` 和 `measurementRevision` 明确本次有效观察范围与重置代次。外层 positionSeconds 是宿主观察值，不是采样级歌曲时间。

测量 worker 独立于播放回调，只有第一个租约建立时启动，最后一个关闭后 join。播放回调只向 8 个固定槽发布双声道 1024 帧块，无测量运算、动态分配或锁等待。数据槽满时不阻塞播放；该次测量明确变为 unavailable/measurement-data-gap，直到调用方显式 reset 或重新订阅，不对遗漏 PCM 插值或继续冒充连续 LUFS。非有限 PCM 同样明确为 measurement-invalid-pcm。

有效块缓冲约 72 KiB/native meter；每租约综合积分最多 36000 个 double 能量记录，最多约 281 KiB/租约。关闭综合测量不预留该记录数组；关闭租约释放积分数组、状态和引用，最后租约同时退出 worker。固定块工作区随 native meter 销毁，非跨进程 RSS 硬限制；主进程不保存 PCM/能量历史，只保存两个小租约与当前请求。单次返回上限 8 KiB，无遥测日志或历史增长。

3 秒无读取、隐藏、runtime 失活、批准版本/权限撤销、内存压力或低负载关闭遥测，会释放租约；沿用既有播放保护。暂停只返回 paused，不携带暂停前读数；观察时长按实际进入 meter 的 PCM 帧累计，不承诺与暂停墙钟时长相等。seek/切歌/宿主重启会取消租约，需要重新订阅；内部 native 代次改变也会清空测量区间并重新预热。没有使用第五阶段会丢帧的最新 FFT 窗口计算连续响度。

## 第七阶段：按需 LRA 响度范围

能力版本为 7，`measurements.loudnessRange` 声明参数和语义。通过现有订阅传入 `loudnessRange:true` 启用，默认 false；要求 `loudness:true`，可与 `integrated:false` 组合。无需新权限或额外订阅。

```js
const meter = await echo.audio.subscribeMeasurements({
  loudness: true, integrated: false, loudnessRange: true, maxIntegratedSeconds: 600
}, frame => {
  if (frame.loudness?.loudnessRangeStatus === 'ready') {
    drawLoudnessRange(frame.loudness.loudnessRangeLu);
  }
}, error => stopMeters(error));
await meter.unsubscribe();
```

定义参考 [EBU Tech 3342（2023）](https://tech.ebu.ch/docs/tech/tech3342.pdf)。复用 K 加权 3 秒能量窗口，每 100 ms 更新；先进行 -70 LUFS 绝对门控，再以绝对门控平均能量以下 20 LU 作相对门控，返回剩余分布第 95 与第 10 百分位之差，单位 LU。分位下标为 `round((n-1)*p)`，从零起算；门限包含等值。不将 LRA 标为峰均比或其他动态范围指标，`certified:false`，未完成标准测试素材全集认证。

返回 `loudness.loudnessRangeLu` 和 `loudnessRangeStatus`。未启用为 null/disabled；不足 3 秒为 null/warming；完整窗口均低于绝对门限为 null/below-gate；可计算为 ready（单一电平分布为 0 LU）。超过 `maxIntegratedSeconds` 后为 null/limit-reached，不滚动遗忘旧记录后冒充完整区间；该上限同时约束综合响度和 LRA，即使 integrated=false 仍生效。衡量的是本次订阅或重置后已观察的区间，不补尾部静音，不承诺整曲离线最终值。很短的观察区间可能不代表整首作品。

重置清空 LRA 分布并重新预热，取消、隐藏、切歌、seek、内存压力和 worker 释放沿用第六阶段。没有额外播放采集、线程、定时器或 IPC。只有启用 LRA 才为它预留数组，每租约最多 36000 个 double（约 281.25 KiB），两租约合计最多增加约 562.5 KiB。计算分位数在非实时读取侧原地分区与选择，保留被相对门控排除的记录以允许后续门限变化；不复制数组，不保存 PCM 或历史结果，仅复用一个分位差标量。关闭租约销毁数组；重置复用同一容量。

## 第八阶段：剩余可配置能力

能力版本 8。保留原调用和默认行为，以下新增选项均不自动启用后台预取；能力查询也不启动解码。

### 当前可用性、相对窗口和点密度

`echo.audio.getAnalysisAvailability()` 返回当前曲目、后端、codec、已知处理采样率/声道及文件/输出/测量的可用原因，不返回路径或 URL。它描述宿主当前观察；`formatSupport:'decode-on-request'` 表示真正解码仍须在请求时确认，查询不会逐文件探测或保证下一个任务槽。网络源不能进入文件分析，DoP/native DSD 不被当作可测 PCM；未知测量格式明确返回未确认。

```js
const availability = await echo.audio.getAnalysisAvailability();
const frame = await echo.audio.analyze({
  trackId, requestId: 'nearby', window: { beforeSeconds: 2, afterSeconds: 1 },
  config: { kind: 'waveform', waveform: 'signed', pointsPerSecond: 256 }
});
```

窗口以宿主收到请求时的播放位置解析，总长最多 10 秒；不能同时传 startSeconds/durationSeconds。曲首/尾只裁掉越界部分，不把窗口向另一方向平移；响应 window 说明锚点、请求边界和裁切，config/startSeconds/endSeconds 说明实际范围。pointsPerSecond 为正数，最多 8192，实际点数为 ceil(实际时长×密度)，仍受 8192 点上限；若同时提供 points，必须与计算结果相等。它表示分析时间的密度，不表示扩大采样精度；有符号波形仍按每桶首样本取值。暂停时锚点不随墙钟推进。seek/切歌的过期结果不交付。

### 文件持续订阅和重新配置

```js
const file = await echo.audio.subscribeFileAnalysis({
  request: { trackId, requestId: 'file-window', window: {beforeSeconds: 1, afterSeconds: 1},
    config: {kind: 'spectrogram', fftSize: 1024, frames: 20} },
  intervalMs: 2000
}, drawMatrix, stopWithError);
await file.update({request: {trackId, requestId:'file-window', window:{beforeSeconds:1,afterSeconds:0},
  config:{kind:'waveform',pointsPerSecond:128}}, intervalMs:1000});
await file.unsubscribe();
```

宿主最多两份文件租约、每身份一份；intervalMs 为 1000～60000 的整数，闲置 65000 ms 过期。开订阅只保存已校验的小配置；每次 readFileAnalysis 才运行现有有界文件任务，SDK 等读取和回调结束后再调度，不积压、不预取或缓存结果。响应带 subscriptionId、sequence、playbackGeneration；每帧重新解析相对窗口。固定区间请求则重复同一区间，不偷偷改成实时窗口。updateFileAnalysis 在无进行中读取时替换配置，读取中返回 read-busy；SDK 的 update 方法同步后续刷新间隔。手动读取不与 SDK 自动拉取混用。

取消会等待现有任务及 FFmpeg/worker 退出；最后租约释放定时器与 discontinuity listener。隐藏、撤权、内存压力、seek、切歌和结束 runtime 同样取消。文件和分块请求共用原有两个 worker 槽、每客户端一个进行中分析；订阅不会额外保留一个 decoder。文件播放已暂停时仍可只读查询相同的源区间，不能当作播放输出。长区间仍使用已有按需分块任务。

### 文件高级测量及动态指标

`analyze({trackId,requestId,config:{kind:'measurements',durationSeconds,...}})` 提供源文件区间的每声道 samplePeakDbFS、rmsDbFS、truePeakDbTP、crestFactorDb、dynamicRangeDb，以及最后窗口 M/S、区间 I 和 LRA。时长最多 14400 秒、任务最多 30000 ms；请求整曲时传已知时长，超时或资源不足明确失败，不为拿完整结果占用播放资源。CUE 范围仍只读其自身区间。

此路径使用已有 [FFmpeg ebur128/astats](https://ffmpeg.org/ffmpeg-filters.html) 滤镜，在独立进程内解码/重采样并处理。仅把白名单里的最新数值送回 worker，最多 4096 字符的残留行，无 PCM、整段日志或元数据历史缓存。缺少所需滤镜的构建返回 analysis-file-measurements-unavailable，不以普通峰值替代 True Peak 或响度。返回 algorithm 和 certified:false；null 表示未预热、门控以下或非有限值，未完成标准认证。分析声道与采样率按 config 选择，测量针对该重采样/声道转换后的表示；不是设备回采，也不声称源布局不同的文件保持原始多声道响度。

动态指标分别命名：crestFactorDb 是采样峰/RMS 的幅度比换算 dB；文件 dynamicRangeDb 使用 astats 的最大峰与最小非零样本比值定义，不能当作 DR 品牌分数或感知动态。native channels 同时返回最新 1024 帧 crestFactorDb；native loudness.peakToLoudnessDb 为本次最高 True Peak 减本次综合 LUFS，未启用或未准备好则 null。LRA 继续独立用 LU 表示。文件 measurement 数值在 measurements 对象里，外层 values 为空，字段单位以名称与能力声明为准。

### 播放输出的变换和独立更新

outputAnalysis 增加：sampleRate（null 保持实际速率，或文件分析相同七档）、format:'byte'、minDb/maxDb、frequencyBands（0～512）、frequencyScale（linear/log）、aggregation（max/mean-power），以及 waveformIntervalMs/spectrumIntervalMs（null 继承 intervalMs，显式值不得小于 intervalMs，最大 1000）。低层轮询仍受 intervalMs 约束，某类数据未到更新时间时该字段为 null、updates 对应 false；不重发上一帧冒充新数据。spectrum 的 smoothing 只随实际计算的频谱推进。

- sampleRate 与 sourceSampleRate 分别说明实际分析和原生来源速率。重采样只在非实时读取侧使用固定 32-tap Hann sinc、窗口边缘 clamp；是分析用转换，不修改音频输出。原生 16384 源帧上限不变，重采样最多处理 4096 个目标样本，超出分别返回 analysis-window-limit / analysis-resampling-budget；不会增大 PCM 环或默默换 FFT 大小。
- 频带按指定范围等距或几何划分，log 要求下限大于零；每带至少一个 FFT bin，否则返回 analysis-empty-frequency-band。max 聚合幅度最大值，mean-power 对幅度平方求均值后开方；再按 format 编码。frequencyRangesHz 提供边界，聚合结果 rawFft=false、layout 为 linear-bands/log-bands，原始频点仍为 raw-fft。
- byte 输出按 minDb/maxDb 对浮点 dB 线性映射并向下取整到 0～255；这两个参数不影响幅度、功率或原始 dB 输出。FFT/窗口归一化沿用第五阶段。窗函数、声道选择、频率范围及每插件状态继续独立。

新增运算不进入 capture/publish，不增加实时锁、动态分配、PCM 副本、采集线程或设备控制。临时样本/FFT 数组随单次读取释放，大小由 FFT 和 4096 重采样预算限定；租约关闭后清空结果与平滑状态。测量、旧电平与 FFT 各自更新周期独立，未公开采样级设备呈现时刻。
