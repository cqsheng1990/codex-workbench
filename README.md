# Codex Workbench

**让 Codex 接续项目、复用经验，并把验证过的方法留下来。**

这是一个本地优先的工作台：Node.js 命令行维护项目和任务状态，Markdown 知识卡保存可复用经验。每次任务先查已有成果，再决定是接续、复核还是新建；结束时记录实际交付和检查结果。

工作台不会训练或改变模型。它让有来源、有状态的文件成为下一次会话能找到的外部记录。

## 需求

- Node.js 20 或更高版本
- Windows、macOS 或 Linux
- 不需要数据库、联网、API key 或第三方运行依赖

## 快速开始

```powershell
git clone https://github.com/cqsheng1990/codex-workbench.git
cd codex-workbench
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" init
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" project add --id my-project --name "My project" --path "D:\Projects\my-project"
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" project list
```

在当前 Codex 全局规则中安装入口：

```powershell
node .\bin\workbench.mjs --root "$HOME\AI-Workbench" integrate install
```

`integrate install` 只更新用户 Codex home 下 `AGENTS.md` 中由 `codex-workbench:begin/end` 标记的区块。它会保留原文件内容，重复运行只更新该区块。传入 `--codex-home DIR` 可指定其他 Codex home；传入 `--projects-root DIR` 可指定该机器的新项目默认父目录。

移除入口：

```powershell
node .\bin\workbench.mjs integrate remove
```

如果不想安装全局命令，可以一直用 `node .\bin\workbench.mjs ...`。在仓库目录运行 `npm link` 后，也可以使用 `codex-workbench` 或 `wb`。

默认个人数据位置是 `%USERPROFILE%\.ai-workbench`；可用 `--root DIR` 或 `CODEX_WORKBENCH_HOME` 改变。个人项目、路径、日志和知识卡都保存在这个数据目录，不在本仓库中。

## 日常流程

```powershell
$wb = "node .\bin\workbench.mjs --root $HOME\AI-Workbench"
```

1. `overview` 查看所有项目的分诊状态、未完成任务和最近完成项。`project list` 查项目；未登记时用 `project add` 登记，批量接入时用 `project import --file ... --dry-run` 预览。
2. `brief <project-id> --query "相关关键词"` 查看当前状态、该项目全部开放任务和相关知识。
3. `task start <project-id> --title "..." --key stable-key --baseline "commit 或文件版本"`。相同任务已有进度、已有完成结果或基准变化时，工具会返回对应记录，不会悄悄新建副本。基准变化后，用 `task reopen <project-id> --id <旧任务ID> --baseline "新基准"` 显式开启影响范围复核。
4. 用返回的 owner token 调用 `task checkpoint`，在关键阶段留存接手信息。被中断后，只有明确接续时才通过 `task resume <project-id> --id <task-id> --takeover --reason "..."` 转移所有权。
5. `task finish` 必须记录至少一项实际检查，以及已经存在的成果文件、未覆盖事项和下一步。完成不代表用户已经认可；用户确认后再调用 `task accept`。
6. 有可复用的新方法时先 `knowledge search`。确有新内容再建知识卡，证据充分后更新为 `verified`。
7. `doctor` 检查项目路径、锁、任务和知识卡问题。

机器可读输出用 `--json`，如 `project list --json`。命令帮助见 `--help`。
完整参数和 JSON 输出格式见 [CLI 命令说明](docs/cli.md)。

## 跨项目管理

`project import` 支持 Codex 桌面项目列表的 JSON 结构。它只登记项目名称、稳定 id 和文件夹入口，不会导入对话内容或创建任务。导入后先用 `project status ID --value active|paused|archived|untriaged` 分诊项目，再为核实仍在做的工作创建任务记录。`overview` 会同时显示所有项目、开放任务状态和最近完成项。

设置 `CODEX_PROJECTS_ROOT` 或运行 `integrate install --projects-root DIR` 来选择新项目的默认父目录。这个个人路径只写入本机 Codex 全局规则，不需要写进公开工作台仓库。

任务状态包括 `in_progress`、`waiting`、`blocked`、`paused`、`complete`。同一项目可以有多个不同任务同时开放；稳定任务键负责阻止同一任务重复登记。若任务文件范围重叠，仍要先协调编辑责任。

## 新项目创建规则

为本机配置一个稳定的项目根目录，再把每个长期项目放在它自己的子目录。创建前先查 `overview`，避免给已有工作另建项目；现有仓库或已有项目保持原位置。新项目根目录稳定，不按日期或每个任务拆分。复制 [项目 README 模板](templates/project/README.md)，填好目标、来源、成果和下一步，再用 `project add` 登记。完整规则见 [新项目创建规范](docs/creating-projects.md)。

## 数据规则

- 项目路径是引用，不搬迁已有代码、文件或历史。
- 工作台记录是交接与索引，不替代原项目文件和验证证据。
- 完成任务保留基准、成果和检查；基准改变时复核受影响部分。
- 知识卡从 `draft` 开始；可复核、证据变化或条件变化时更新状态。
- 文件锁只协调工作台 CLI 对记录的写入，不能阻止其他程序直接改项目文件。
- 不把密钥、令牌或未经许可的私人资料写入工作台记录。

## 开源与来源

工作方法受到 [AIPanda0222/ai-workbench](https://github.com/AIPanda0222/ai-workbench) 启发，重点是项目接续、按任务选读经验和基于证据维护知识。本项目采用独立实现与原创文档，不复制该仓库文件；二者没有隶属或背书关系。

本项目按 MIT 许可证发布。
