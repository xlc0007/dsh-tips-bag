# 提示词袋 (Tips bag)

把常用提示词按名字存起来，随时调用。DSH 左侧栏一个图标进入，列表只显示名字，点名字查看或修改正文。数据是明文 JSON，放在**你首次打开时选择的文件夹**里——可以直接备份、同步，也能让其他 AI 读取。

A local prompt library for DSH. Click the sidebar icon, see only names, click one to read or edit its text. Prompts live in a plain JSON file inside the folder **you choose on first open**, so you can back it up, sync it, or let other AI tools read it.

![list](assets/screenshot-1.png)

## 功能 / Features

- 左侧栏入口 + 整页面板 / Sidebar entry with a full panel
- 列表只显示名字，点名字编辑正文 / Names only in the list; click to edit
- 新建、搜索、导入、导出、刷新，全部是图标按钮 / New, search, import, export and refresh as icon buttons
- 行内一键复制 / Copy a prompt with one click
- `Ctrl/Cmd+S` 保存、删除二次确认、未保存草稿恢复 / Save, delete confirmation and draft restore
- 数据是纯 JSON，无数据库、无账号、不联网 / Plain JSON, no database, no account, no network calls

## 安装 / Install

### 方法一：命令行从 GitHub 安装 / CLI from GitHub

需要本机有 Git 和网络。在终端运行：

```sh
dsh plugin add xlc0007/dsh-tips-bag
```

如果上面的简写不被识别，改用仓库地址：

```sh
dsh plugin add https://github.com/xlc0007/dsh-tips-bag
```

也可以直接用发布包：

```sh
dsh plugin add https://github.com/xlc0007/dsh-tips-bag/releases/download/v1.0.0/dsh-tips-bag-1.0.0.tgz
```

Requires Git and network access. Run one of the commands above in a terminal.

### 方法二：在 DSH 界面里安装 / From the DSH UI

下载 [v1.0.0 的 tgz](https://github.com/xlc0007/dsh-tips-bag/releases/download/v1.0.0/dsh-tips-bag-1.0.0.tgz) 并解压，打开 **插件 → 添加插件**，选择解压出来的 `package` 目录。本插件没有构建步骤，选完即可用。

Download the tgz, unpack it, open **Plugins → Add plugin** and pick the unpacked `package` folder. No build step is needed.

### 方法三：从插件市场安装 / From the plugin market

市场收录后，可在 DSH 插件市场搜索 “Tips bag” 一键安装。

Once listed, install it from the DSH plugin market by searching for “Tips bag”.

首次打开会显示一个“选择存放位置”的页面：填一个绝对路径，或直接用默认位置 `~/DSH/tips-bag`。

On first open you get a "choose a folder" screen: enter an absolute path, or use the default `~/DSH/tips-bag`.

## 数据 / Data

```json
{
  "version": 1,
  "updatedAt": "2026-11-29T05:00:00.000Z",
  "prompts": [
    {
      "id": "p_abc123",
      "name": "翻译成英文",
      "body": "Translate the following text into natural English:",
      "createdAt": "2026-11-29T05:00:00.000Z",
      "updatedAt": "2026-11-29T05:00:00.000Z"
    }
  ]
}
```

文件旁边会自动生成 `notebook.json.bak`（上次保存前的备份）。插件不会上传任何内容。

A `notebook.json.bak` backup is written next to the file. Nothing is uploaded.

## 说明 / Notes

- 插件不能把文本自动填进对话输入框——复制后请自己粘贴。The plugin cannot insert text into the composer; copy and paste.
- 更换存放位置：删掉 `~/.dsh-tips-bag/settings.json` 后重新打开面板，按引导重新选择。To change the folder, remove `~/.dsh-tips-bag/settings.json` and reopen the panel.
- 导入会按 `id`，再按 `name` 合并；只有 `updatedAt` 更新才覆盖。Import merges by `id`, then `name`, and only overwrites when `updatedAt` is newer.

## License

MIT © 2026 xlc0007
