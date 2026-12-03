# Product

<!-- impeccable:product-schema 1 -->

Inferred from spec issue #1 and `GLOSSARY.md`, then confirmed by the project lead. Lines marked _(assumption)_ were not confirmed.

## Platform

web

## Users
Families with kids aged 8 and up in North Macedonia (and relatives abroad _(assumption)_), 3–4 players, each on their own phone, tablet or laptop, playing together online in a private **Соба** they joined through a shared link. Typical scene: an evening at home, phones held in portrait, a parent helping a child read place names _(assumption)_.

## Product Purpose
Нова земја is an online board game on a fixed hex map of North Macedonia. Players trade and build with the five resources real places produce, and learn which place produces what along the way. Success: a family finishes a game to 10 points and remembers which Поле gave them пченица.

## Positioning
Every **Поле** is a real named place producing its real resource, and every Премин is a real border crossing. The geography is the game, not a skin: names, production log lines („Пелагонија: Ана +1 пченица“) and one-sentence field facts teach the country without quizzes.

## Operating Context
- Private Соба joined by link, nickname and colour; no accounts, lobby, chat, spectators, timers or bots.
- Server-authoritative play; each player sees only their own hand.
- Phones from 360 px wide, touch-first; tablets and laptops too.

## Capabilities and Constraints
- Macedonian Cyrillic UI only; code identifiers are English per `GLOSSARY.md`.
- Free, no ads, analytics, cookies or third-party scripts or requests (no font CDNs): system fonts or self-hosted files with Cyrillic coverage.
- Art is flat vector SVG made in-house. No AI-generated images.
- Never mention or visually evoke Catan (`docs/research/catan-clone-legal.md`); never copy its rule text or art.

## Evidence on Hand
- Map layout: `src/rules/board.ts` (21 Полиња, 9 Премини); geometry draft `docs/map-draft.svg`.
- Field facts: one sentence per Поле and per Знаменитост in `src/rules/fieldFacts.ts`, sourced from `docs/research/producers-and-trade-posts.md`.

## Product Principles
- The place comes first: every name stays readable at 360 px.
- Learning by playing, never by testing.
- Calm and fair for an 8-year-old: nothing hidden that the rules show, nothing rushed.
- Nothing leaves the family's Соба: no tracking, no outside requests.

## Accessibility & Inclusion
- Kids from 8 read the UI: plain words, large tap targets, readable Cyrillic at small sizes.
- Resources must be told apart by more than colour _(assumption)_.
