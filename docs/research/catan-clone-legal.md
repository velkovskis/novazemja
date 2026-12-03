# Catan-style clone: what to avoid (research notes)

**Not legal advice.** This is a desk review of public sources, written to inform product decisions. Have a lawyer admitted in North Macedonia and one in the EU/US review the final name, art and rule text before launch. "Unverified" marks anything I could not confirm from a source that owns the claim.

Scope: a browser game with Catan-like mechanics (hex map, resources, dice, build/trade) but its own name, art, terminology and freshly written rules, targeting North Macedonia.

---

## 1. What CATAN GmbH / Catan Studio (Asmodee) claim as IP

Source for everything in this section unless noted: the owner's own policy page, <https://www.catan.com/guidelines-dealing-intellectual-property-catan> (dated 1 Jan 2017 on the page; also mirrored at <https://www.catanstudio.com/ip-policy>).

- **Owner/licensing.** CATAN GmbH (Rossdorf, Germany) owns the trademarks and is copyright holder with CATAN Studio, Inc. (same page). Catan Studio is a wholly owned subsidiary of Asmodee and licensee (<https://ilr.law.uiowa.edu/sites/ilr.law.uiowa.edu/files/2023-02/A5_SeamanTran.pdf>, §V.C.4, citing BoardGameGeek).
- **Copyright.** They claim protection for "original manifestation of an idea" (text, art), and say the idea itself is not protected. Example infringement they give: text or artwork derived from CATAN material (same page).
- **Trademark.** They claim trading "in whole or part identified with an existing mark" infringes. They explicitly say that promoting a product "because it contains—or is compatible with" CATAN material, or using CATAN to draw attention to a product (e.g. in an Amazon headline), is trading on the mark (same page). They add: "We will not allow any changes to our graphic trademarks."
- **Registrations (examples, not a full list).**
  - EUIPO: word mark and three figurative marks, classes 9, 16, 28 (<https://intellectual-property-helpdesk.ec.europa.eu/news-events/news/board-games-pt-2-trade-marks-latin-america-following-path-settlers-catan-ticket-ride-and-wingspan-2023-12-05_en>). That page reports a WIPO international registration for the same classes, naming China and the US. Whether it designates North Macedonia: **unverified** (TMview/Madrid Monitor are JS apps and I did not query them; check `tmdn.org/tmview` and `ippo.gov.mk`).
  - Brazil: CATAN word mark in classes 25, 28, 41; Chile and Brazil combined marks (same EU helpdesk page).
  - US: THE SETTLERS OF CATAN (Reg. 4,328,606), CATAN (Reg. 5,633,058), and a figurative sun/fortress logo (Reg. 5,652,223), per footnote 485 of the Iowa Law Review article above.
- **Trade dress / design claims.** I found **no** published trade-dress or registered-design claim over the hex board, the 19-tile island shape, or the pieces. The Iowa Law Review article (same §V.C.2) says Catan is not patented, that its tile/piece artwork is likely copyrighted, but that simple shapes (house/road pieces, hexagon tiles) are likely not copyrightable and the rules are not protected under US 17 U.S.C. §102(b). This is a law-review opinion, not a court ruling: **uncertain** as to trade dress.
- **Policy on fan-made / derivative games.** The catan.com page is restrictive, not permissive:
  - "Fair use" is described narrowly: a SINGLE handmade version for personal use, or satire/commentary such as reviews.
  - Publishing a derivative work needs a licence and a notice "Published with the permission of CATAN Studio, Inc. and its licensor CATAN GmbH."
  - "Each and any direct (e.g., sale) or indirect (e.g., website that generates income via advertisement) commercial exploitation is not accepted."
  - "Freeware is still governed by intellectual property law," including electronic versions of non-electronic games.
  - Contact for permission: ip@catan.com; they say the answer "may be unfavorable."
  - These are their *claims*; they cover works "based upon" or derived from CATAN IP. They are not a statement of what the law forces a from-scratch game to do. Where a game with new art/rules falls under this policy is **uncertain**.
- **Policy on descriptive mentions.** Catan's fan-page guidance (as summarised by Public Knowledge, who read it when it was live at `catan.com/en/download/?Catan_Fan_Pages.htm`) says descriptive use of the name in URLs is not allowed "because we do not want search engines to place unofficial offers before the official offers": <https://publicknowledge.org/settlers-of-catan-makes-legal-threats-can-it-back-them-up-hint-no>. I did not find that old fan-pages page still online (**unverified** whether current).

---

## 2. Documented enforcement against clones / lookalikes

Only **one** documented action found. I found no DMCA/app-store removal records, lawsuits, or court rulings against a Catan clone. Absence of evidence only: private takedowns would not be public.

### Island Settlers (Android app), 2010–2011
- **Product:** an Android game by a Canadian developer ("Neil", omnionic.com), a Catan-style game called *Island Settlers* with different tile art (<https://publicknowledge.org/settlers-of-catan-makes-legal-threats-can-it-back-them-up-hint-no>).
- **Trigger:** Catan's lawyers emailed claims of copyright and trademark infringement and threatened to "ask our US legal team to take every action necessary" (same PK article). Per PK, they argued: (a) the rules plus an introductory "fable" are copyright-protected; (b) mentioning "Catan" in the app description was trademark infringement/dilution. PK's lawyer called these claims "questionable (if not patently untrue)" and the "fable" theory "simply ridiculous" for this case.
- **Outcome:** the developer gave up and withdrew the game, saying he could not afford to fight, even if the claims were wrong. Source for the developer's own account: <https://omnionic.com/2010/12/island-settlers-development-comes-to-an-unfortunate-end/> (cited by PK and Techdirt; I did not open it directly). Coverage: <https://www.techdirt.com/2011/02/22/how-lawyers-settlers-catan-abuse-ip-law-to-take-down-perfectly-legal-competitors/>.
- **Lessons (from the cited sources, not a court ruling):** no court decided anything. The threat worked because of cost, not merits. What was alleged: copyright in the rules/story text; trademark via use of the word CATAN in the app's description. The game's name was *not* alleged confusingly similar by PK's account; PK notes Catan could try that argument with survey evidence.
- Both parties referred to US law; Catan is German, the developer Canadian (PK, same article). Which law would actually govern is not settled in any source.

### colonist.io: no enforcement found
- The Iowa Law Review article (§V.C.3) states Catan "declined to act" against Colonist, though it was similar "in both gameplay and graphics", and that Colonist has 13M+ games played. This is a 2022 snapshot; whether anything has happened since: **unverified** (a 2026 web search returned no enforcement news).
- Reddit commentary on the legality is opinion only and not citable for law: <https://www.reddit.com/r/Colonist/comments/jhgrra/serious_question_why_isnt_colonist_getting_sued>.

---

## 3. How existing lookalikes operate today

### colonist.io (most relevant)
- **Naming.** Today "Colonist". Original name was *Katan.io* "a clear nod to the original game" (<https://www.inverse.com/gaming/colonist-settlers-of-catan-online-free-game>, launched Dec 2017, renamed later; the CrazyGames distribution link on the press kit still reads `katan-io`). The rename away from a Catan-derived name is consistent with trademark caution, but I found no source stating the reason: **unverified**.
- **Describes itself in Catan's terms.** Site title "Play Settlers of Catan Alternative - Free Online Game"; press kit: "web game alternative to the top selling board game Settlers of Catan"; its screenshots are labelled "Colonist Settlers of Catan Base Game Board"; its tournament/partner listings use "Catan" names (<https://colonist.io/press-kit>). The Iowa article notes its rules URL uses "catan-rules." This is the exact behaviour Catan's own policy says it does not accept (§1 above) and it has not, so far as sources show, led to action. Treat as a tolerated risk, not a safe harbour.
- **Disclaimer.** "The web game Colonist.io has no association with the board game Settlers of Catan" (<https://colonist.io/press-kit>).
- **Legal position stated by the operator.** "Colonist is 100% legal according to U.S. laws" and quotes the US Copyright Office on games (same page). Operator is based in California per its terms (<https://colonist.io/terms>); its founder grew up in Turkey and lived in Singapore (Inverse). Founder says all code and visuals are original (Inverse).
- **What it changed.** Own art, own code. It keeps Catan's board, resources, victory points (10 to win, per press kit) and base rules; it adds extras (Earth and Black Forest maps; its own Seafarers and Cities & Knights versions, per press kit). So it changed expression, not mechanics.
- **Monetisation.** Banner ads and an online store of extras (Inverse). Catan's policy says ad-funded sites are "indirect commercial exploitation" (§1).
- **Terms of use.** Over-18 only (<https://colonist.io/terms>). **Note:** relevant if your audience is kids 8+; not a legal-clone issue.

### Others
- **Pioneers (open-source, ex-"Gnocatan").** Mentioned by commenters as a Catan-like game (<https://www.techdirt.com/2011/02/22/how-lawyers-settlers-catan-abuse-ip-law-to-take-down-perfectly-legal-competitors/>, comments). I did not open its project page or confirm its naming history: **unverified**.
- Other lookalikes (e.g. "Settlr" and various `.io` clones) appeared in search; I did not find a primary source describing their disclaimers, so I do not report on them.
- The only licensed route I found: official digital games listed at <https://www.catan.com/explore-catan/digital-games> (cited by the Iowa article, fn. 483; not opened).

---

## 4. General law on game mechanics

### United States (background only; target market is not the US)
- US Copyright Office: "The idea for a game is not protected by copyright. The name or title given to the game and the methods for playing it are not protected by copyright." But "the text describing the rules of the game or the graphic art appearing on the gameboard or container" may be protected. <https://www.copyright.gov/register/tx-games.html>
- Fuller text, Circular/FL-108 "Copyright Registration for Games": "Once a game has been made public, nothing in the copyright law prevents others from developing another game based on similar principles." Quoted by colonist.io from <https://www.copyright.gov/fls/fl108.pdf> (archived: <https://web.archive.org/web/20210401234123/https://www.copyright.gov/fls/fl108.pdf>). I read it only via the quote on <https://colonist.io/press-kit> and the Reddit thread; the Copyright Office page above is the primary source I opened.
- Circular 33 (works not protected): ideas, methods, systems, names/titles/short phrases, familiar symbols and designs — <https://copyright.gov/circs/circ33.pdf>. I did not read its body; the search snippet only confirms this circular lists those categories.
- Patent: the Iowa Law Review article says game rules are generally unpatentable under current US eligibility law (§I, §VI). Catan is "not patented" (§V.C.2).
- Trademark: protects the name/logo against confusingly similar use (Iowa article §I). PK argues accurately describing "like Catan" is not infringement (nominative/descriptive use, "Toyota Camry parts" analogy) and that dilution applies only to *famous* marks, which Catan is not in PK's view (<https://publicknowledge.org/...>). This is one advocate's analysis, **uncertain**.

### European Union
- **Copyright protects expression, not ideas.** CJEU *Levola Hengelo* (C-310/17) recalls WIPO Copyright Treaty Art. 2: "Copyright protection extends to expressions and not to ideas, procedures, methods of operation or mathematical concepts as such": <https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62017CJ0310>. Work = "author's own intellectual creation" plus an expression of it (same line of case law: *Cofemel* C-683/17 <https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:62017CJ0683>, citing *Infopaq* C-5/08).
- **Functionality of software is not protected** (*SAS Institute v World Programming*, C-406/10): press release <https://curia.europa.eu/jcms/upload/docs/application/pdf/2012-05/cp120053en.pdf>. That is about programs, not board-game rules; it is analogous only (**uncertain** as authority for game rules). Note it also means *your* code is yours: nobody can claim your implementation of the same rules.
- **EU IP Helpdesk (Commission-funded SME service) on board games**, <https://intellectual-property-helpdesk.ec.europa.eu/news-events/news/board-games-revival-and-its-intellectual-property-challenge-pt-1-2023-11-06_en>:
  - "game mechanics themselves cannot be protected";
  - the written rulebook text *can* be protected as an original literary work;
  - the example given: a patent over "players trade resources, build settlements, and earn points" would impact Catan-style games, which is why it says games/rules are excluded from patents under European patent law;
  - visual components (board, cards) of Catan are copyright-protected; EU design law and 3-year unregistered Community design may protect the look of pieces. (A helpdesk blog, not law; the specific claim on unregistered designs I did not verify against EU regulation text.)
  - Trademark: registrations protect the *name*, "prevents others from falsely claiming to be the creators of the game."
- Note on EU trademark scope: an EU trade mark does **not** cover North Macedonia, which is outside the EU. See below.

### North Macedonia
- **Copyright Law (Law on Copyright and Related Rights).** WIPO Lex text of the version in OG No. 115/2010: <https://www.wipo.int/wipolex/en/text/437390>. Art. 16: the following "shall not be considered as a copyright work: 1. Ideas, theories, concepts, operation methodologies, or mathematical concepts, regardless of the manner of explanation or expression." Art. 12: a copyright work is "an intellectual and individual creation in the field of literature, science and art." Art. 38: an adaptation (translation, modification or other alteration) is protected, but rights in it "shall in no way affect the rights in the adapted work", i.e. a derivative of a protected work needs the original author's rights respected. So the Macedonian text mirrors the idea/expression split. Note: this is the 2010 consolidated version on WIPO Lex; WIPO lists later amendments (to 2021) and I did not compare them, so the current wording of Art. 16 is **unverified**.
- **Member status.** North Macedonia has belonged to the WTO since 4 Apr 2003 and the WIPO Copyright Treaty since 4 Feb 2004 (<https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/North_Macedonia?qa=2>; secondary source). Under those treaties foreign works (German/US) are protected locally on the same footing as local works (general treaty principle; **I did not find a source for this specific claim**).
- **Trademark law (Law on Industrial Property).** WIPO Lex text, OG No. 21/2009 (older version): <https://www.wipo.int/wipolex/en/text/437665>. Art. 291(2)–(3): infringement includes "unauthorised use ... imitation, association"; imitation is deemed to exist "if the average consumer ... may notice the difference only if he pays special attention, or if the trademark is for the translation or transcript i.e. transliteration." Practical reading (**my inference**): a Macedonian-script rendering such as "Катан" of a mark CATAN registered in North Macedonia would count as imitation. This applies only if Catan holds a mark valid there; see §1 (unverified). Registrations are made at IPPO (State Office of Industrial Property), valid 10 years: <https://iplaw.nexa.mk/en/trademark> (law-firm explainer, secondary). Which version of the law is in force today: **unverified**.
- **Case law / enforcement on board-game clones in North Macedonia.** **Nothing found.** I found no Macedonian court decision, IPPO decision, or official guidance about game mechanics or board-game clones. The only statements are the statutory texts above.
- **Not researched / gaps:** unfair-competition (passing-off) law; design protection under Macedonian industrial-design rules; where a purely online service "targets" for jurisdiction purposes. **Unverified**.

---

## Checklist (derived only from the findings above)

**Do**
- Write your own rule text from scratch in your own words and structure; the rulebook text is copyrightable even though the rules are not (US Copyright Office; EU IP Helpdesk; MK Art. 16).
- Draw all art yourself (tiles, resource icons, development-card art, box/logo, board layout visuals); tile and card artwork is the part Catan can protect (Iowa article §V.C.2; PK).
- Write your own code (copyright protects your expression; SAS v WPL analogy).
- Use a distinct name that is not CATAN/KATAN/"Settlers of Catan" or a Cyrillic transliteration of them (Catan policy; MK Art. 291(3); Colonist renamed from Katan.io).
- Do a trademark clearance in North Macedonia (IPPO register, TMview, Madrid Monitor) for your own name and for CATAN, and ideally in the EU/US (EU helpdesk page; nexa.mk).
- Register your own mark and domain (EU helpdesk part 2 as the model; at IPPO for MK).
- Keep a visible "not affiliated" disclaimer (Colonist does so; it is not proof of safety).
- Keep a dated record of your design process, original sketches and rule drafts, so independent creation can be shown (my inference; no source).
- Make the Macedonian geography and theme the distinguishing material of the game (a fixed North-Macedonia map is not Catan's island; follows from copyright protecting only expression, Art. 16 / FL-108).
- Keep a lawyer on call for a cease-and-desist: Island Settlers shows that Catan can threaten on weak grounds and that cost, not merit, decided the outcome (PK, Techdirt).

**Don't**
- Don't use the word CATAN (or "Settlers of Catan", or the Catan sun/fortress logo) in your name, page titles, URLs, tags, app-store text or ads, even to say "alternative to Catan"; it is exactly what Catan's policy calls trading on its mark, and was the trigger in Island Settlers, though PK argues descriptive comparison is lawful (see §2). Colonist does this and has not been sued so far (as of the 2022 source), which is tolerated risk, not permission.
- Don't copy or trace Catan tile, card or box artwork, icon sets, or text from the rulebook, including "fable"/story text (Catan policy; PK; USCO).
- Don't copy rulebook phrasing or Catan-specific terms; use your own terminology (my inference from "text describing the rules may be protected").
- Don't say or imply Catan's endorsement; and don't use "compatible with Catan" or "Seafarers"/"Cities & Knights" names for expansions (Catan policy §Trademark names those titles).
- Don't count on a patent shield for Catan's mechanics against you: none was found and EU/US law excludes game rules from patents (EU helpdesk; Iowa article); but keep checking for new patents on specific digital features (my inference).
- Don't assume the lack of a lawsuit against Colonist means safety: it's an enforcement-choice, not a ruling (Iowa article).
- Don't rely on this file for Macedonian-law conclusions: no Macedonian authority specific to game clones was found, and the statute versions I read may be out of date.
