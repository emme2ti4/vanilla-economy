# Changelog

## 1.2.0

- Minecraft **26.1 and 26.2** support: the same zip now works on every 26.x release (26.1,
  26.1.1, 26.1.2, 26.2, 26.3, 26.4, 26.4.1). The shop shows what your version has: 1,400 items
  on 26.1, 1,430 on 26.2, 1,535 on 26.3, 1,562 on 26.4.
- Fixed for LAN and Realms: one player could place blocks for another to mine at full pay,
  because placed blocks were counted per player. The count is now shared by the whole world:
  any block placed cancels the pay of the next one of the same kind mined, whoever mines it.
  In singleplayer nothing changes.
- Worlds from 1.1.1 keep what was already counted: every player's placed blocks are added to
  the shared count on the first load.

## 1.1.1

- Fixed: placing a block and breaking it again paid every time (logs, stone, dirt, obsidian,
  and 200 coins per break for ancient debris, which always drops itself). Now every block you
  place cancels the pay of the next one of the same kind you mine, so it nets to zero. Only
  crops were protected before.
- If you build with logs (or any other paid block), the next ones of that kind you mine pay
  nothing until it evens out.
- Blocks placed before updating to 1.1.1 aren't counted, so nothing changes for existing builds.

## 1.1.0

- Minecraft **26.4 and 26.4.1** support. The same zip still works on 26.3; on 26.4 it picks up
  the new content by itself.
- New on 26.4, 27 more items in the shop:
  - a new **Calcite, Ice & Snow Bricks** page under Stone & Masonry (21 blocks: calcite,
    polished calcite and calcite brick variants, packed ice bricks, chiseled packed ice, snow
    bricks)
  - Brittle Ice, Icicle and Ice Crystal (Soil, Sand & Ice), Ice Ball (Mob Drops), Chiseled
    Soulshale (Caves & Deep Dark) and the Flurry music disc
- Killing a frostbite pays 6 coins, like a zombie.
- Moving a world from 26.3 to 26.4 keeps every wallet; the shop catalog updates on the first
  load. Nothing changes for 26.3 worlds.
- The earnings scoreboards are now named after what they count (`ve.mined.stone`,
  `ve.killed.zombie`, ...) instead of `ve.s0` to `ve.s100`, so new game versions can't mix them
  up. The old ones are removed automatically on the first load.

## 1.0.2

- Fixed: worlds using the pack were flagged as "experimental settings", so Realms would not
  load them and singleplayer showed a warning when opening the world. The cause was the
  Esc-menu / Quick Actions shortcut, which needed a dialog file; any such file counts as
  experimental. The shortcut is removed: use `/trigger shop` and `/trigger balance` (or the
  clickable buttons in the welcome message).
- The build now refuses to include anything except functions, so this cannot come back.

## 1.0.1

- Fixed: the "Sell my backpack" preview did not update when you moved items in or out of
  your backpack while it was open. It now refreshes live (the sale itself was always correct).
- Fixed: the same for "You carry" and the SELL ALL button on an item's page.

## 1.0.0 — first public release

For Minecraft Java Edition 26.3.

- Chest shop opened with `/trigger shop`: a 6-row double chest with 1,535 items in
  10 categories and 62 sub-categories, 45 items per page.
- Item page with amount buttons (−64 to +64), Buy, Sell and Sell all.
- "Sell my backpack" with confirmation; hotbar, armour and enchanted, renamed or damaged
  items are never sold.
- Prices derived from vanilla recipes, with an automated check that no recipe can be bought,
  crafted and sold at a profit.
- Progression unlocks for iron, diamond, Nether, trial-chamber, netherite, End, dragon and
  beacon items.
- Automatic earnings for mining, digging, chopping, harvesting, breeding, fishing and killing
  monsters, with Silk Touch and re-placed blocks excluded.
- `/trigger balance`, an Esc-menu and Quick Actions entry, and a small API for other packs.
- A wallet from the earlier "Economy" data pack (`currency` score) is carried over.
