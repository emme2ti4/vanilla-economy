# Playtest checklist (about 5 minutes)

Any survival world on Minecraft 26.1 to 26.4 with the pack installed (`npm run world` makes one). No cheats needed.
If something looks wrong, note the step number.

## Quick setup on a local server

`npm test` already checks the pack's logic. To see how the game itself counts something (for example
placed blocks), `tools/playtest.mjs` does the server side for you:

```
MC_VERSION=26.4.1 npm run playtest -- up      # build, start the server, make a stone test spot
# in the game: Multiplayer → Direct Connection → 127.0.0.1:25591
npm run playtest -- kit                       # tools and blocks in the hotbar, aimed at the target cell
npm run playtest -- aim oak_log               # a "natural" log in the target cell (placed by the server)
npm run playtest -- score                     # wallet, fraction and placement debt
npm run playtest -- down
```

You stand still looking at the cell two blocks ahead: left click breaks what's there, right click
with a block in hand places one there. Set `MC_VERSION` the same way for every command (in PowerShell:
`$env:MC_VERSION = "26.4.1"`).

## 1. Start
- [ ] A welcome message appears; `/trigger balance` shows `Wallet: 250`.

## 2. Earning
- [ ] Break a few dirt and stone blocks, chop a log: a small `+N` appears above the hotbar
      and `/trigger balance` goes up.
- [ ] Kill a mob (at night): it pays.
- [ ] Place a log from your inventory and break it again: no `+N`, the balance doesn't move.
      Then chop a log from a tree: it pays again.

## 3. Opening the shop
- [ ] `/trigger shop` — a double chest named "Shop" appears right in front of you.
- [ ] Right-click it: a 6-row chest full of grey panes with category icons in the middle.
- [ ] Standing against a wall, `/trigger shop` says there is no room and places nothing.

## 4. Clicking
- [ ] Click **Wood**: the chest switches to the wood types without closing.
      The item you clicked does **not** stay on your cursor or in your inventory.
- [ ] Click **Oak**, then hover items: each shows Buy / Sell prices.
- [ ] Click **Oak Log**: amount panes, BUY, SELL and the wallet nugget appear.
- [ ] Click **+16**, then **+1**: the paper in the middle shows the new amount.
- [ ] Shift-clicking and double-clicking panes never gives you an item.
- [ ] Pressing Q on a shop item does not drop anything you can pick up.

## 5. Buying and selling
- [ ] **BUY**: logs arrive in your inventory, the wallet nugget shows fewer coins, a message
      appears above the hotbar.
- [ ] **SELL**: logs leave your inventory, coins go up.
- [ ] **SELL ALL** sells every oak log you carry.
- [ ] Buying with too few coins says so and takes nothing.
- [ ] Ores & Minerals → Ingots & Gems → Diamond: shows "Locked" until you have found a diamond.

## 6. Your own items are safe
- [ ] Put one of your own items into a shop slot (swap it with a pane): it pops back out on top
      of the chest and the pane returns.
- [ ] Put some cobblestone in your backpack and a tool in your hotbar, go back to the first
      screen (arrow), click **Sell my backpack** → **Yes**: the cobblestone is sold, the hotbar
      is untouched.

## 7. Closing
- [ ] The barrier (bottom right) removes the chest. Nothing drops.
- [ ] Open it again, walk 10 blocks away: the chest disappears by itself.
- [ ] Open it, break one half of the chest: both halves vanish and nothing drops.
- [ ] Opening the world shows **no** "experimental settings" warning (needed for Realms).
