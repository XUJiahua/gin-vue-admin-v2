// Synthetic frontend-fixture handler ownership only, not a production worker API.
export function createTunnelHandlerJobs() {
  const pending = new Set()
  const rejectedClasses = new Map()
  const summary = () => ({ pending: pending.size, rejected: [...rejectedClasses.values()].reduce((sum, count) => sum + count, 0), rejectedClasses: Object.fromEntries(rejectedClasses) })
  return {
    track(work) {
      const job = Promise.resolve().then(work)
      pending.add(job)
      void job.then(() => pending.delete(job), error => {
        let label = 'other'
        try {
          const name = error?.name
          if (['Error', 'TypeError', 'SyntaxError', 'ReferenceError', 'TimeoutError', 'AssertionError'].includes(name)) label = name
        } catch { /* Unknown error objects never become public text. */ }
        rejectedClasses.set(label, (rejectedClasses.get(label) || 0) + 1)
        pending.delete(job)
      })
      return job
    },
    summary,
    async join() {
      await Promise.allSettled([...pending])
      return summary()
    }
  }
}
