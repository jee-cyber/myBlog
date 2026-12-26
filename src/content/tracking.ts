import type { Chapter } from './types'

export default [
  {
    heading: '两次查询，晚到的那次还算数吗？',
    paragraphs: [
      '一票快递已经签收，为什么第二天还在被反复查询？把两轮调度画在同一条时间线上，就能看到一种可能。第一轮发出去的请求迟迟没有回来，第二轮查到了签收，先把任务标成完成。随后第一轮终于超时，异常处理又给这票快递排了下一次查询。',
      '两次请求单独看都很合理。问题出在写回时，第一轮还以为自己拥有这条任务。如果只凭单据 ID 更新，数据库根本分不清谁有资格安排下一次执行。给定时器加一把全局锁也有代价，一家承运商响应慢，其他几家的单子都得等。',
    ],
  },
  {
    heading: '把领取任务和完成任务分开',
    paragraphs: [
      '我把竞争范围缩到单票。扫描只负责找出到期候选，拿到候选后，再用一次带条件的更新申请短期租约。只有更新成功的执行者才能去查轨迹。每次领取都生成一个新标识，即使同一个进程再次领到同一票，也用不同的标识。',
      '如果拿着行锁去查轨迹，网络有多慢，数据库里的锁就得拿多久。我把外部请求放在事务之外，返回后再核对领取标识，连同租户、承运商和运单号一起作为更新条件。下面用 TypeScript 伪代码表示这次写回，假定 updateWhere 在数据库里执行一条原子更新。',
    ],
    code: {
      lang: 'typescript',
      text: `async function finish(job: Claim, delivered: boolean) {
  const changed = await tasks.updateWhere({
    tenant: job.tenant, id: job.id,
    carrier: job.carrier, trackingNo: job.trackingNo,
    lease: job.lease,
  }, {
    done: delivered, lease: null, leaseUntil: null,
    failures: 0, nextRun: delivered ? null : nextPoll(),
  })
  return changed === 1 ? 'saved' : 'stale'
}`,
    },
  },
  {
    heading: '跳过、失败和完成，分开记',
    paragraphs: [
      '领取后我会再读一次业务单。比如仓库刚换了一张面单，候选里还是旧号码。这时应当释放本次租约，记录跳过。如果记成失败，新号码就得平白多等一轮。如果记成成功，监控又会显示刚同步过。',
      '确实失败的单子才延后重试。我倾向于先用有上限的线性退避，连续失败就逐次拉长间隔，成功后清零。失败写回也得带上同一组条件。上面那次迟到的超时，恰好就发生在最容易漏掉校验的异常分支里。',
    ],
  },
  {
    heading: '故意让第一次请求最后返回',
    paragraphs: [
      '复现时可以让一个测试替身扣住第一次响应，推进测试时钟，让第二个执行者接手并写入签收。接着分别放回旧的在途响应和超时异常，检查两条路径的更新行数都为零，签收标记和失败次数保持不变。',
      '这个实验只能证明旧任务改不了新任务的调度状态。租约到期后，外部系统仍有可能收到两次查询。若还要保存每一条轨迹事件，就得另外验证事件去重，不能从任务表的结果推断明细也只写了一次。',
    ],
  },
] satisfies Chapter[]
