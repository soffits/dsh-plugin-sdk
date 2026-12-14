const CATALOG_TTL_MS = 60_000

function toSelection({ provider, model, reasoningEffort }) {
  return { provider, model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) }
}

export async function sessionModelOf(ctx, sessionId) {
  if (typeof sessionId !== 'string') return undefined
  const agent = ctx.get('agents')?.get(sessionId)
  if (typeof agent?.model?.current === 'function') {
    const current = agent.model.current()
    return current === undefined ? undefined : toSelection(current)
  }
  const query = ctx.get('sessionQuery')
  if (typeof query?.observeSession !== 'function') return undefined
  let observation
  try {
    observation = await query.observeSession(sessionId)
    const view = observation?.projections?.values?.modelSelection
    const recorded = view?.next ?? view?.pending ?? view?.lastUsed
    return typeof recorded?.provider === 'string' && typeof recorded?.model === 'string' ? toSelection(recorded) : undefined
  } catch {
    return undefined
  } finally {
    observation?.[Symbol.dispose]?.()
  }
}

export async function selectSessionModel(ctx, agent, selection) {
  const picked = toSelection(selection)
  const llm = ctx.get('llm')
  if (typeof llm?.resolveCallConfig === 'function') await llm.resolveCallConfig({ ...picked })
  agent.model.select(picked)
}

export function defaultModelOf(ctx) {
  try {
    const selection = ctx.get('agentDefaultModel')?.currentSelection()
    if (typeof selection?.provider === 'string' && typeof selection?.model === 'string') return toSelection(selection)
  } catch {
  }
  return undefined
}

export function isGoneModel(catalog, selection) {
  if (catalog === undefined || typeof selection?.provider !== 'string' || typeof selection?.model !== 'string') return false
  if (catalog.failures.some((failure) => failure?.id === selection.provider)) return false
  return findModel(catalog, selection) === undefined
}

export function sameSelection(left, right) {
  return left?.provider === right?.provider && left?.model === right?.model && left?.reasoningEffort === right?.reasoningEffort
}

function readCatalog(ctx) {
  const models = ctx.get('modelController')
  if (typeof models?.catalog === 'function') return models.catalog()
  const session = ctx.get('sessionController')
  if (typeof session?.modelCatalog === 'function') return session.modelCatalog()
  return undefined
}

export function createModelCatalog(ctx) {
  let cached
  let loadedAt = 0
  let pending
  return {
    async load(fresh = false) {
      if (!fresh && cached !== undefined && Date.now() - loadedAt < CATALOG_TTL_MS) return cached
      pending ??= (async () => {
        const reading = readCatalog(ctx)
        if (reading === undefined) return undefined
        const catalog = await reading
        cached = { groups: Array.isArray(catalog?.groups) ? catalog.groups : [], failures: Array.isArray(catalog?.failures) ? catalog.failures : [] }
        loadedAt = Date.now()
        return cached
      })().finally(() => { pending = undefined })
      try {
        return await pending
      } catch {
        return cached
      }
    },
  }
}

export function findModel(catalog, selection) {
  const group = catalog?.groups.find((entry) => entry.id === selection?.provider)
  const model = group?.models.find((entry) => entry.id === selection?.model)
  return model === undefined ? undefined : { group, model }
}

export function modelName(catalog, selection) {
  if (selection === undefined) return '?'
  return findModel(catalog, selection)?.model.name ?? selection.model
}

export function effortChoices(model, defaultLabel) {
  const reasoning = model?.reasoning
  if (reasoning === undefined) return []
  return [
    ...(reasoning.defaultEffort === undefined ? [{ id: undefined, name: defaultLabel }] : []),
    ...reasoning.efforts.map((effort) => ({ id: effort.id, name: effort.name })),
  ]
}

export function effortName(catalog, selection, defaultLabel) {
  const reasoning = findModel(catalog, selection)?.model.reasoning
  const effective = selection?.reasoningEffort ?? reasoning?.defaultEffort
  if (effective === undefined) return defaultLabel
  return reasoning?.efforts.find((effort) => effort.id === effective)?.name ?? effective
}

export function pickedSelection(current, provider, model) {
  const same = current?.provider === provider && current?.model === model.id
  const reasoningEffort = same ? current.reasoningEffort ?? model.reasoning?.defaultEffort : model.reasoning?.defaultEffort
  return toSelection({ provider, model: model.id, reasoningEffort })
}

