# 偏好变更的受控性能基准

英文版本: [README.md](README.md)

## 结论

这些受控运行不支持最终 UI 存在可测量的性能差异。中位任务时间仅相差 43ms，范围重叠。最终 UI 的 FPS 中位数持平或更高。这不代表零掉帧或内存使用完全相同。

## 方法

- 采样机器有 8 个 CPU 核心。负载平均值在 5.27 到 9.68 之间，因此旧版本与新版本交替运行，共同承担后台噪声。
- 旧版本使用临时 worktree 中的 `feat/sidebar-navigation`，提交为 `359a6aa`。只加入 fixture、模拟 LLM、离线页面和诊断钩子。新版本使用最终工作树。
- 双方都使用 NSH 0.9.0 开发宿主、全新数据目录、相同的 typical fixture、确定性模拟 LLM 响应和离线页面。这不是打包应用或生产网络测量。
- 每对先运行旧版本，再运行新版本。核心循环和每个 FPS 场景各报告每侧 5 次完整运行，失败运行单独计数。
- `nsh test` 在 `MetricRun` 捕获步骤失败时仍可能以零状态退出。分析因此读取每行 `METRIC`，要求 `ok=12` 且导航成功，不信任进程退出码。

每对使用的命令：

```sh
nsh test --target macos --filter 'core loop pointer Light' .agents/skills/verify-arcnote/drive/ui-core-loop.test.tsx
nsh test --target macos --fps -v --filter 'fps: transitions in Light typical' .agents/skills/verify-arcnote/drive/ui-fps.test.tsx
nsh test --target macos --fps -v --filter 'fps: transitions in Dark reduced motion' .agents/skills/verify-arcnote/drive/ui-fps.test.tsx
nsh test --target macos --fps -v --filter 'fps: extreme scenario' .agents/skills/verify-arcnote/drive/ui-fps.test.tsx
```

日志位于 `core/` 和 `fps/`。完整套件日志保留在 `../before/drives.log` 与 `../after/drives.log`。

## 核心循环

| 指标 | 旧 UI | 最终 UI |
|---|---:|---:|
| 完整运行 | 5 | 5 |
| 失败运行 | 1 | 1 |
| 中位总时间 | 22.544 秒 | 22.587 秒 |
| 总时间范围 | 22.106 至 29.001 秒 | 22.354 至 22.729 秒 |
| 中位浏览导航 | 1.465 秒 | 1.446 秒 |
| 导航范围 | 1.417 至 7.713 秒 | 1.428 至 1.451 秒 |

43ms 的中位差异小于运行间波动，不能构成可测量差异。完整套件的 Light 运行耗时 28.422 秒，其中导航 7.406 秒。旧版本受控运行也有 29.001 秒离群值，其中导航 7.713 秒。这些离群值均保留，没有删除。

主要耗时在任务的其他部分。Note 编辑中位数旧版本为 6.558 秒，最终为 6.534 秒。打开 Wiki 页面中位数旧版本为 4.076 秒，最终为 4.019 秒。侧栏操作挂载不在导航路径上。

一次旧版本运行（`core/before-11.log`）和一次最终运行（`core/after-6.log`）在导航及依赖的 Capture、Ingest 步骤失败。两者都计入失败数。所有中位数只使用完整的 12/12 步运行。

## FPS 与内存

每个单元格汇总五次交替运行。FPS 与 p95 是各运行中位数的中位数。最大超预算占比和内存是这些运行中的最大值。

| 场景 | 版本 | 中位 FPS | p95 帧时间中位数 | 最大超预算 | 最大内存 |
|---|---|---:|---:|---:|---:|
| Light | 旧 | 38 | 8.65ms | 8% | 92.8 MB |
| Light | 最终 | 39 | 8.83ms | 12% | 98.3 MB |
| Dark reduced motion | 旧 | 30 | 2.22ms | 8% | 93.0 MB |
| Dark reduced motion | 最终 | 36 | 2.24ms | 7% | 91.1 MB |
| Extreme 四窗格 | 旧 | 40 | 19.42ms | 38% | 150.7 MB |
| Extreme 四窗格 | 最终 | 41 | 18.96ms | 29% | 148.0 MB |

最终 Light 的最大内存样本比旧版本高 5.5MB。内存按实测报告，不宣称完全不变。长帧离群值仍随运行变化，因此证据不证明零掉帧。

## 相关性与限制

每个完整核心循环运行都完成了 Capture、Ingest、Ask、File、Lint、Note 编辑和错误恢复。截图与指标行确认工作发生在计时区域内。基准不测量真实 provider 延迟、生产网络延迟、VoiceOver，或使用用户真实数据目录的打包应用。
