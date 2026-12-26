import type { Chapter } from './types'

export default [
  {
    heading: '同一张截图，两个确认请求',
    paragraphs: [
      '一张账单截图里有一笔 80 元的支出。识图结果把它读成了 800 元，我改完数字，按下确认。网络有点慢，又按了一次。现在后端要回答两个问题。我确认的究竟是哪一个金额？这两次点击应该记几笔？',
      '在本地账本里，我把识图结果当成一份可以编辑的提案。金额、日期和去向都可以在界面上改。只有经过校验、生成了草稿的那一版数据，才有机会进入写入流程。模型即使在输出里填了“用户已确认”，也拿不到这次写入权。',
    ],
  },
  {
    heading: '让工作流停在一个能恢复的位置',
    paragraphs: [
      '我用 LangGraph 把查询和写入分成两条路径。查询在工具结果校验后就可以生成回答。写入先生成草稿，再进入等待确认的节点。这里特意拆开了两步，因为从 interrupt 恢复时，等待节点会从头执行。把创建草稿放在它前面，恢复时只需要接着处理已有的编号。',
      '工作流检查点存在单独的 SQLite 文件里。它负责记住对话停在哪一步。账本这边则给草稿保留一份经过校验的内容快照，按固定顺序序列化，再用会话、动作和内容摘要识别重复提交。800 改成 80 会得到另一份草稿，旧凭据也就无法确认新金额。',
    ],
  },
  {
    heading: '把“还可以写吗”放进更新条件',
    paragraphs: [
      '禁用确认按钮能挡住一次手抖。遇到超时重发，两个请求依然可能同时读到“待确认”。所以我在校验会话和确认凭据后，用一次条件更新认领草稿。下面用 TypeScript 伪代码表示同一笔本地事务中的成功路径，updateIf 对应一条 SQL，返回受影响行数。',
    ],
    code: {
      lang: 'typescript',
      text: `function confirm(tx: Transaction, draft: VerifiedDraft) {
  const changed = tx.drafts.updateIf({
    id: draft.id, session: draft.session,
    digest: draft.digest, status: 'pending',
    expiresAt: { gte: tx.now() },
  }, { status: 'committing' })

  if (changed !== 1) return tx.replaySuccessOrReject(draft.id)
  const entry = tx.ledger.insert(draft.snapshot)
  tx.drafts.markSucceeded(draft.id, entry)
  return entry
}`,
    },
  },
  {
    heading: '测试要让两个请求真的撞上',
    paragraphs: [
      '我在并发测试里放了一道同步屏障。两个请求都读完草稿之后，再一起放行，继续做真实的凭据校验和数据库更新。最后核对两份响应里的记录编号，再查账本，确实只有这一笔。另一个用例拿旧凭据确认修改过金额的新草稿，预期请求被拒绝，账本保持原样。',
      '这里有个容易忽略的取舍。同一会话里，动作和所有字段完全相同的两次操作会被视为重试。如果产品需要连续记录两笔完全一样的支出，我会给每一次明确的“再记一笔”分配独立操作编号，让重试沿用旧编号。单靠金额和日期猜不出人的意图。',
    ],
  },
] satisfies Chapter[]
