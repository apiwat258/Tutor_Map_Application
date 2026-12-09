# Learning Module: project instructions

These instructions apply to work on this repository and to learning-data actions performed while working in this workspace. The user's current explicit instructions take precedence. Read [the learning standard](docs/LEARNING_STANDARD_TH.md) before designing, creating, importing, or changing modules, lessons, workshops, assessments, progression rules, or related assistant workflows.

## Non-negotiable operating rules

- The site is a learning organizer and assessment tool. External learning resources are supplied by the user; never invent sources, working links, access, grades, attempts, or completion. Keep a missing resource or assessment visibly pending.
- Use the planned hierarchy **module → chapter → sublesson → learning resource, practice, and knowledge check → timed chapter exam**. The optional pretest, when present, is untimed and must be submitted with every question answered or marked unsure/unknown. See the standard for details and open decisions.
- Do not silently change the meaning of a day, a chapter, an assessment, or a pass rule to imitate a feature the running site does not support. The current site has a flat sequence of learning days; the blueprint and schema are preparation artifacts, not imports and not evidence that nested chapters or workshop gates exist.
- Progress is sequential. A later sublesson or chapter must not be represented as unlocked until its prerequisites are complete; a chapter requires its configured timed final assessment and passing threshold. Retakes and revisiting completed material must remain possible. Preserve the existing pretest contract and per-learner separation.
- Workshop completion and review are an **open decision**. Do not invent a default such as automatic AI review or self-certification. Record the proposed mode as unresolved until the user chooses; never report work as verified without evidence.
- Keep user-supplied and existing learning data, learner identities, attempts, scores, links, and progress intact. Inspect the actual target and current state before an authorized change. Do not add unrelated modules, days, exams, sources, or requirements, or silently replace a complete question list. Never use a real learner's attempt for testing.
- Prefer AI to prepare and arrange the requested material; do not make the learner format JSON or manually upload unless they ask to do so. Use real source material and the separate [exam import guide](docs/EXAM_GUIDE_TH.md) when questions are needed. Do not expose answer keys before an independent attempt.
- Distinguish a draft, a configured item, a verified source, a completed activity, and assessed mastery. A schema check validates structure only; it does not verify source access, question quality, grading, storage, deployment, or actual progress. Report what was really changed and checked.
- Keep the mobile interface concise and consistent. Learning resources, exercises, and assessment should be distinct; do not put an entire lesson or hidden rules into a long goal/description field.
- Git and GitHub are the source of version history for project files. Do not create old-version folders or backup copies in the workspace. Git history is not a backup of D1 learning data or R2 uploads.

## Before working with learning content

1. Read the standard and check the live module, learner, existing progress, and available tool capabilities, using read-only calls first.
2. Clarify only decisions that are necessary; otherwise prepare a draft with unknown fields marked pending and state any proposed settings as proposals. The user can explicitly authorize AI to decide settings.
3. Do not publish incomplete or fictional material as ready. If the existing application cannot implement the requested contract, say so and prepare the missing work rather than claiming the rule is enforced.
4. After an authorized change, verify the affected target and report the actual outcome. Preserve in-progress attempts and previously recorded results unless the user specifically requests otherwise.
