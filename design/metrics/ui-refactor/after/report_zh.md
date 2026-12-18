# UI 重构 before/after 报告

由 `bun run scripts/ui-report.ts` 生成。时间包含真实 macOS 测试驱动和 NSH 静默等待。它们是任务时间，不是独立渲染基准。
只有全部步骤完成时才比较总时间。失败与重试保留在表中。每种主题和输入方式各运行一次，因此运行间差异不能作为显著性估计。

## dark

| 步骤 | Before ms | After ms | 差值 | Before 状态 | After 状态 | 点击 before/after | 按键 before/after |
|---|---:|---:|---:|---|---|---:|---:|
| ready | 475 | 508 | +33 | ok | ok | 0/0 | 0/0 |
| browse-navigate | 4018 | 2930 | -1088 | ok | ok | 0/0 | 0/0 |
| capture | 324 | 918 | +594 | ok | ok | 1/1 | 0/0 |
| open-sources | 362 | 513 | +151 | ok | ok | 1/1 | 0/0 |
| ingest-plan | 400 | 522 | +122 | ok | ok | 1/1 | 0/0 |
| ingest-confirm | 221 | 177 | -44 | ok | ok | 1/1 | 0/0 |
| open-wiki-page | 4135 | 4859 | +724 | ok | ok | 1/1 | 0/0 |
| chat-ask | 2082 | 2070 | -12 | ok | ok | 3/3 | 1/1 |
| chat-file | 1862 | 1984 | +122 | ok | ok | 2/2 | 0/0 |
| lint-fix | 1819 | 2208 | +389 | ok | ok | 2/2 | 0/0 |
| note-edit | 6633 | 7459 | +826 | ok | ok | 2/2 | 4/4 |
| error-recover | 2941 | 3257 | +316 | ok | ok | 0/0 | 0/0 |

Total: 25272 ms before, 27405 ms after. All after steps completed.

## keyboard-dark

| 步骤 | Before ms | After ms | 差值 | Before 状态 | After 状态 | 点击 before/after | 按键 before/after |
|---|---:|---:|---:|---|---|---:|---:|
| ready | 36 | 34 | -2 | ok | ok | 0/0 | 0/0 |
| browse-keyboard | 1590 | 1864 | +274 | ok | ok | 0/0 | 4/4 |
| capture-keyboard | 271 | 194 | -77 | ok | ok | 0/0 | 1/1 |
| sources-keyboard | 15272 | 15926 | +654 | ok | ok | 0/0 | 1/1 |
| confirm-keyboard | 13732 | 14782 | +1050 | ok | ok | 0/0 | 1/1 |
| chat-keyboard | 5116 | 5457 | +341 | ok | ok | 0/0 | 4/4 |
| file-keyboard | 13511 | 13727 | +216 | ok | ok | 0/0 | 1/1 |
| note-keyboard | 45469 | 17545 | n/a | failed | ok | 0/0 | 2/3 |
| palette-keyboard | 917 | 904 | -13 | ok | ok | 0/0 | 2/2 |

Total: 95914 ms before, 70433 ms after. All after steps completed.

## keyboard-light

| 步骤 | Before ms | After ms | 差值 | Before 状态 | After 状态 | 点击 before/after | 按键 before/after |
|---|---:|---:|---:|---|---|---:|---:|
| ready | 32 | 35 | +3 | ok | ok | 0/0 | 0/0 |
| browse-keyboard | 1592 | 1785 | +193 | ok | ok | 0/0 | 4/4 |
| capture-keyboard | 174 | 195 | +21 | ok | ok | 0/0 | 1/1 |
| sources-keyboard | 15336 | 16845 | +1509 | ok | ok | 0/0 | 1/1 |
| confirm-keyboard | 13664 | 14060 | +396 | ok | ok | 0/0 | 1/1 |
| chat-keyboard | 5151 | 5347 | +196 | ok | ok | 0/0 | 4/4 |
| file-keyboard | 13464 | 13636 | +172 | ok | ok | 0/0 | 1/1 |
| note-keyboard | 44591 | 17839 | n/a | failed | ok | 0/0 | 2/3 |
| palette-keyboard | 5147 | 948 | n/a | failed | ok | 0/0 | 1/2 |

Total: 99151 ms before, 70690 ms after. All after steps completed.

## light

| 步骤 | Before ms | After ms | 差值 | Before 状态 | After 状态 | 点击 before/after | 按键 before/after |
|---|---:|---:|---:|---|---|---:|---:|
| ready | 476 | 488 | +12 | ok | ok | 0/0 | 0/0 |
| browse-navigate | 3970 | 8009 | +4039 | ok | ok | 0/0 | 0/0 |
| capture | 334 | 359 | +25 | ok | ok | 1/1 | 0/0 |
| open-sources | 336 | 389 | +53 | ok | ok | 1/1 | 0/0 |
| ingest-plan | 413 | 517 | +104 | ok | ok | 1/1 | 0/0 |
| ingest-confirm | 209 | 313 | +104 | ok | ok | 1/1 | 0/0 |
| open-wiki-page | 4067 | 4556 | +489 | ok | ok | 1/1 | 0/0 |
| chat-ask | 1910 | 2167 | +257 | ok | ok | 3/3 | 1/1 |
| chat-file | 1891 | 2715 | +824 | ok | ok | 2/2 | 0/0 |
| lint-fix | 1810 | 2009 | +199 | ok | ok | 2/2 | 0/0 |
| note-edit | 6514 | 7866 | +1352 | ok | ok | 2/2 | 4/4 |
| error-recover | 2856 | 3192 | +336 | ok | ok | 0/0 | 0/0 |

Total: 24786 ms before, 32580 ms after. All after steps completed.

## 矩阵与交互失败

Before：4 recorded failures. After：0 recorded failures.


## 帧率与内存样本

| 阶段 | FPS 样本 | 中位 FPS | 最大超预算占比 | 最大内存 |
|---|---:|---:|---:|---:|
| Before | 76 | 33 | 13% | 144.9 MB |
| After | 74 | 27 | 33% | 143.1 MB |

FPS 与内存汇总整个 `--fps -v` 驱动，包含空闲、Page 切换、四个 WebView 和启动过程，不能隔离动画成本。

## 分场景帧率样本

| 场景 | 运行 | 样本 | 中位 FPS | p95 帧时间中位数 ms | 最大超预算占比 | 最大内存 MB |
|---|---|---:|---:|---:|---:|---:|
| startup | before-1 | 3 | 18 | 7.37 | 5% | 62.3 |
| light | before-1 | 32 | 37 | 10.57 | 5% | 91.9 |
| dark-rm | before-1 | 33 | 33 | 2.39 | 6% | 109.4 |
| extreme | before-1 | 8 | 36 | 16.79 | 13% | 144.9 |
| startup | before-2 | 2 | 16 | 43.21 | 9% | 62.0 |
| light | before-2 | 32 | 38 | 9.12 | 17% | 96.4 |
| dark-rm | before-2 | 30 | 37 | 2.27 | 8% | 113.9 |
| extreme | before-2 | 8 | 38 | 14.80 | 8% | 153.6 |
| startup | before-3 | 2 | 28 | 7.79 | 4% | 61.5 |
| light | before-3 | 32 | 36 | 8.96 | 20% | 98.0 |
| dark-rm | before-3 | 30 | 19 | 2.81 | 11% | 113.5 |
| extreme | before-3 | 7 | 42 | 3.55 | 8% | 150.6 |
| startup | after-1 | 3 | 4 | 121.68 | 33% | 59.3 |
| light | after-1 | 33 | 31 | 10.31 | 20% | 100.8 |
| dark-rm | after-1 | 30 | 27 | 4.53 | 20% | 102.9 |
| extreme | after-1 | 8 | 41 | 18.74 | 12% | 143.1 |
| startup | after-2 | 2 | 15 | 48.31 | 14% | 57.0 |
| light | after-2 | 32 | 33 | 9.15 | 15% | 98.2 |
| dark-rm | after-2 | 30 | 25 | 2.35 | 11% | 94.0 |
| extreme | after-2 | 8 | 38 | 17.70 | 18% | 139.6 |
| startup | after-3 | 2 | 11 | 62.77 | 29% | 56.1 |
| light | after-3 | 32 | 35 | 9.90 | 20% | 96.1 |
| dark-rm | after-3 | 30 | 19 | 2.41 | 12% | 94.7 |
| extreme | after-3 | 8 | 38 | 21.75 | 31% | 141.2 |

before 与 after 在日志存在时各包含最多三次运行。长帧离群值的运行间波动大于 before/after 中位数差值，不能据此宣称零掉帧或退化。
