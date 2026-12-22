export const STYLE_ID = 'dsh-transfers-style'

export const CSS = `
.tr-root{display:contents}
.tr-said{position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.tr-card{position:fixed;z-index:65;top:calc(84px + env(safe-area-inset-top));right:16px;width:344px;max-width:calc(100vw - 16px);max-height:min(56vh,420px);box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 8px 28px rgba(0,0,0,.14);-webkit-user-select:none;user-select:none;animation:tr-in .2s ease-out}
.tr-head{flex:none;display:flex;align-items:center;gap:2px;padding:4px 8px 4px 14px}
.tr-title{flex:1;min-width:0;min-height:36px;display:flex;align-items:center;gap:6px;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:13px;font-weight:500;line-height:20px;text-align:left;font-variant-numeric:tabular-nums;cursor:pointer}
.tr-title span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tr-title .tr-state{flex:none;font-weight:400;color:var(--dsw-alias-label-tertiary)}
.tr-title svg{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary)}
.tr-icon.tr-icon{width:28px;padding:0;flex:none;color:var(--dsw-alias-label-tertiary)}
.tr-icon svg{width:14px;height:14px}
.tr-rows{margin:0;padding:0 8px 8px;list-style:none;overflow:auto;overscroll-behavior:contain}
.tr-row{display:flex;align-items:center;gap:10px;min-height:48px;padding:4px 0 4px 6px;animation:tr-in .2s ease-out}
.tr-type{flex:none;width:28px;height:28px}
.tr-what{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.tr-name,.tr-status{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tr-name{font-size:13px;line-height:18px}
.tr-status{font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.tr-row[data-transfer=done] .tr-status{color:var(--dsw-alias-state-success-primary)}
.tr-row[data-transfer=failed] .tr-status{color:var(--dsw-alias-state-error-primary);white-space:normal}
.tr-actions{flex:none;display:flex;align-items:center;gap:6px}
.tr-track{display:block;height:4px;margin-top:3px;border-radius:2px;background:var(--dsw-alias-border-l2);overflow:hidden}
.tr-track span{display:block;height:100%;border-radius:2px;background:var(--dsw-alias-state-business-primary);transform-origin:left;transition:transform .4s ease-out}
.tr-track[data-status=paused] span{background:var(--dsw-alias-label-tertiary)}
.tr-card>.tr-track{flex:none;margin:0 14px 10px}
@keyframes tr-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media (width<=640px){.tr-card{left:8px;right:8px;width:auto}}
@media (pointer:coarse){.tr-title{min-height:44px}.tr-icon.tr-icon{width:40px;height:40px}.tr-actions button{min-height:40px}}
@media (prefers-reduced-motion:reduce){.tr-card,.tr-row{animation:none}.tr-track span{transition:none}}
`
