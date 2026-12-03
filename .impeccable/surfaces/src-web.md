---
version: 1
slug: "src-web"
primary_target: "src/web"
related_targets: []
---

# Board (src/web)

Scope: the SVG board of the 21 Полиња and the field-fact panel; later the game screen around it. Mode: Operate. Audience: families with kids 8+, each on their own phone, evening at home. Task: read the map (names, numbers, Премини, Невреме) and tap a Поле to learn its fact. Constraints: 360 px wide, touch-first; no outside requests; flat in-house SVG.

Decision substitution: run as a subagent with no question tool; direction inferred from the brief and spec #1, not confirmed by the owner.

## Direction contract

THESIS: the board is a hiking map of the country, waymarked like its mountain trails; refuses the felt-table "board game box" look and the generic flat-UI hex grid.

OWN-WORLD: cool limestone ground; flat unoutlined fields in muted natural hues separated by ground-colour gaps; trail-blaze red and white (red ring, white centre) as the one accent; ink near-black; Fira Sans Condensed, self-hosted, signpost lettering.

STORY: a child sees where each real place is, what it gives, and which number makes it pay; tapping a Поле reads one true sentence about it.

FIRST VIEWPORT: phone: slim header, the board full width, the fact plate under it with an invitation to tap. Laptop: board left at full height, fact plate right.

FORM: number tokens are trail blazes (red ring, white disc; 6 and 8 solid red); each Премин is a red-white striped boom barrier on its edge with a signpost plate naming the crossing and its rate; the selected Поле is ringed in ink. seed: seed:ead6b19c76440160

RISK: small type on phones; every label is sized in board units and checked at 360 px.
