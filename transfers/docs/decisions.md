# Decisions

- **In the SDK, as a service.** Several plugins move files, and each drawing its own corner card means cards on top of each other. None of those plugins should need another one, and all may use the SDK already.
- **Feeds hand over their whole list.** The owner of a transfer already has its state; replacing the list on each change needs no add, update and remove calls that can drift apart.
- **Drawn in DSH's `shell.overlay` slot** with DSH's own Button, Tooltip and file icons, so theme, language and page lifetime come with it. The card itself is portalled to the body, as DSH's own toast is: the slot's layer lies under a preview that fills the screen, which is where a phone downloads from. Its level, 65, is between DSH's floating panels (60) and the phone's sidebar drawer (70), so it never covers the drawer's buttons.
- **Top right, under the header.** At the bottom the card covers the message box and its send button on common window sizes. On a phone it is a strip with one overall bar; it opens by itself when something waits for the person.
- **Time left is the rate of the last ten seconds**, measured against now, so a stalled transfer shows a growing time rather than a frozen one. It starts after a second and a half and is rounded, since a jumping number says less than a coarse one.
- **How long finished rows stay follows how long the transfer took.** Someone who waited three seconds is still looking; someone who waited five minutes is elsewhere, so that row waits for them. Time on a hidden page doesn't count.
- **Screen readers hear changes of state only**, from a live region of its own; the card's ticking numbers are not announced.
