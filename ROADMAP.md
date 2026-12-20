# NeuroVoice roadmap: 100 steps to a real AAC product

Checked items are done. NeuroVoice is the web prototype. The Swift Student Challenge app must be written entirely by ry.

## A. Core typing
- [x] 1. Dwell selection (mouse/touch)
- [x] 2. Head pointer via webcam (MediaPipe)
- [x] 3. One-switch scanning (Space or blink)
- [x] 4. Text-to-speech with a voice picker
- [x] 5. 6,000-word predictor with bigram context
- [x] 6. Learns the user's words on-device
- [x] 7. Saved phrases
- [x] 8. Predictor extracted to `lm.js` with a first-letter index (0.02 ms per keystroke)
- [x] 9. Predictor learns the user's word order (bigrams), not only words
- [ ] 10. Sentence-level prediction (next-phrase suggestions)
- [ ] 11. Optional on-device small LLM for rephrasing (WebGPU, off by default)
- [ ] 12. Two-switch scanning and row-column/group scanning options
- [ ] 13. Auto-scan vs step-scan settings
- [ ] 14. Eye-gaze support (webcam gaze estimation, calibrated)
- [ ] 15. EEG/BCI input via NeuroTendrils (P300 or motor imagery select)
- [ ] 16. EMG/sip-and-puff switch via Web Serial/HID
- [x] 17. Undo last selection
- [ ] 18. Spelling correction for typos
- [x] 19. Abbreviation expansion ("tyvm" → "thank you very much")
- [ ] 20. Topic boards (medical, food, family) with symbols

## B. Accessibility (WCAG 2.2 AA)
- [x] 21. Keys are real buttons with accessible names
- [x] 22. Rows are labelled groups
- [x] 23. Tap/click and Enter activation alongside dwell
- [x] 24. Visible focus ring
- [x] 25. Live region for the message
- [x] 26. Large-key mode
- [ ] 27. High-contrast and low-vision themes, contrast checked by axe
- [x] 28. Respect prefers-reduced-motion
- [ ] 29. Screen-reader walkthrough (VoiceOver, NVDA) documented
- [ ] 30. Adjustable key size and spacing per user
- [ ] 31. Left-handed and one-side layouts
- [ ] 32. Audio feedback on selection (earcons)
- [ ] 33. Partner-assisted scanning mode (auditory scan)
- [ ] 34. Dwell cooldown and accidental-selection guard settings
- [x] 35. axe-core accessibility test in CI (0 WCAG A/AA violations)

## C. Clinical usefulness
- [ ] 36. Interview 3 SLPs/AAC specialists (student-led)
- [ ] 37. Pilot with 3 users with motor impairments (with consent, IRB-style review)
- [ ] 38. Measure WPM and error rate per input method
- [ ] 39. Keystroke savings rate from prediction
- [ ] 40. Fatigue measure for long sessions
- [ ] 41. Emergency phrase with a loud alert
- [ ] 42. Caregiver remote view (opt-in, end-to-end encrypted)
- [ ] 43. Voice banking: use the user's own synthesized voice
- [ ] 44. Multi-language (Spanish, Chinese)
- [ ] 45. Export communication log for clinicians (privacy-preserving)

## D. Engineering quality
- [x] 46. Unit tests for the predictor (node --test)
- [x] 47. Playwright end-to-end test (type, suggest, save, keyboard)
- [x] 48. CI on every push
- [x] 49. package.json scripts
- [ ] 50. Split index.html into modules (started: lm.js, app.js)
- [ ] 51. TypeScript types via JSDoc and `tsc --checkJs`
- [ ] 52. ESLint and Prettier in CI
- [ ] 53. Lighthouse CI (performance, accessibility, PWA scores)
- [ ] 54. Visual regression screenshots
- [ ] 55. Test the scanning mode with fake timers
- [ ] 56. Test the head pointer with a recorded landmark stream
- [ ] 57. Error boundary and crash reporting (local only)
- [ ] 58. Bundle MediaPipe locally for fully offline head tracking
- [ ] 59. Memory/CPU profile on a low-end Chromebook
- [ ] 60. Battery impact on a tablet

## E. Product and packaging
- [x] 61. Installable PWA with offline cache
- [ ] 62. Public live demo on GitHub Pages (needs a public repo or paid plan)
- [ ] 63. Settings import/export (move to a new device)
- [ ] 64. Optional encrypted sync
- [ ] 65. Android app via TWA
- [ ] 66. iPad app (the Swift version, written by ry)
- [ ] 67. Desktop app via Tauri
- [ ] 68. Versioned releases with a changelog
- [x] 69. LICENSE (MIT)
- [ ] 70. Privacy policy (no data leaves the device by default)

## F. Security and privacy
- [x] 71. Content Security Policy (inline script moved to app.js)
- [ ] 72. Subresource integrity for any CDN file
- [ ] 73. localStorage contents documented and clearable
- [ ] 74. No analytics by default
- [ ] 75. Threat model for caregiver mode
- [ ] 76. Dependency audit in CI
- [ ] 77. Security policy (SECURITY.md)
- [ ] 78. Camera permission UX: explain before asking
- [ ] 79. Camera frames never stored or sent
- [ ] 80. Penetration test of sync (if built)

## G. Documentation
- [ ] 81. User guide with GIFs per input method
- [ ] 82. Caregiver quick-start card (printable)
- [ ] 83. Clinician guide (settings by condition)
- [ ] 84. Developer guide
- [ ] 85. Accessibility statement
- [ ] 86. FAQ
- [ ] 87. Video demo (60 s)
- [ ] 88. Research summary of results
- [ ] 89. Contributor guide
- [ ] 90. Translations guide

## H. Impact (Blue Ocean, Fellows, NYT STEM)
- [ ] 91. Pitch deck with user evidence
- [ ] 92. Partner with an ALS association chapter
- [ ] 93. Pilot with a school special-education program
- [ ] 94. Track active users (opt-in counter only)
- [ ] 95. Collect testimonials with consent
- [ ] 96. Cost comparison vs commercial AAC devices ($8k–$15k)
- [ ] 97. Grant application for tablets
- [ ] 98. NeuroTendrils Labs lesson: build your own switch
- [ ] 99. Publish WPM results
- [ ] 100. v1.0: pilot-tested, WCAG audited, installable on any device
