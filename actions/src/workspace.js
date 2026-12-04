export function recentWorkspace(workspaces, sessionsById) {
  let best
  let bestTime = Number.NEGATIVE_INFINITY
  for (const workspace of workspaces.items ?? []) {
    let latest = Number.NEGATIVE_INFINITY
    for (const id of workspace.sessionIds ?? []) latest = Math.max(latest, sessionsById?.[id]?.updatedAt ?? Number.NEGATIVE_INFINITY)
    if (latest === Number.NEGATIVE_INFINITY) latest = Date.parse(workspace.createdAt) || 0
    if (best === undefined || latest > bestTime) {
      best = workspace.workspaceId
      bestTime = latest
    }
  }
  return best
}
