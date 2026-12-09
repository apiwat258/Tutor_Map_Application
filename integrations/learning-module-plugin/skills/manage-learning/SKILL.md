---
name: manage-learning
description: Manage the user's Learning Module study plans and assessments through the connected app when asked to create, update, or review learning modules, chapters, sublessons, exercises, or exams.
---

# Learning Module

Use the connected **Learning Module · พื้นที่เรียน** app for actual changes. Plans drafted in chat are not saved until the app confirms them. If the necessary tools are unavailable or fail, say what remains unsaved; do not claim the website was updated.

Before changing a plan, call `get_learning_rules` and inspect the relevant learner and module using `list_modules` and `get_module`. The learner accounts are `mark` and `sister`; do not move material between them. Use stable IDs when creating or updating items, and check the actual existing IDs before changing them. Do not expose answer keys to the learner before an assessment.

## Standard

- Each module may have an optional pretest. When assigned, it is untimed and must be completed before the plan opens; every question needs an answer or an explicit uncertainty mark.
- Arrange the plan into ordered chapters and sublessons. A sublesson has learning resources, a practical exercise the learner self-confirms, and a quiz. Each step and each sublesson must be completed in order.
- Each chapter has a timed final exam with a pass threshold; passing it opens the next chapter. Pick suitable timing and threshold for the learning goal, and do not invent sources or links. Missing activities stay visibly pending.
- Use real provided or successfully created learning resources. When the user asks for new materials, follow the `study-materials` skill; otherwise leave absent resources pending. Do not fabricate links, claim to have checked access, or turn a practice confirmation into automatic grading.
- Use `save_module`, `save_chapter`, `save_sublesson`, and `save_chapter_exam` as appropriate; `save_exam` handles the optional pretest and existing legacy assignments. Read the tools' current schemas for required fields. Check saved structure, exam placement, timing and pass settings with `get_module` and, when appropriate, `get_exam` before reporting success.
- For generated listening tests, follow `study-materials` and upload each verified MP3 with `upload_exam_audio` before saving the exam; use the returned URL. Keep existing attempts and audio intact, and report any unavailable tool or untested playback.
- Existing legacy day-based plans and attempts remain intact. New structured chapters on those modules follow the existing days; do not silently replace, reorder, reset, or delete existing work. Ask for clarification only when the requested change cannot be made without choosing between materially different outcomes.

For complete field examples and exam formats, consult the website's [usage guide](https://learning-module-together-20261208.mark1654.chatgpt.site/guide) and its exam guide when needed. Keep the reply to the learner concise and say what is ready or still pending.
