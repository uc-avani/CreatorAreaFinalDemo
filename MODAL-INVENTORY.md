# Platform modal inventory

Shared presentation: `platform-modals.css`. Dynamic registration: `platform-modals.js`. Single-select form fields use the catalogue’s `ib-checklist-dd` / `ib-checklist-menu` bounded dropdown with a full-width field variant, keeping the native select as the underlying form value. Existing bounded Assign & Todo controls are retained; searchable checkbox lists use the same visual treatment.

| Page | Modal | Implementation |
|---|---|---|
| index.html | coverUploadModal | Bootstrap |
| index.html | deleteConfirmModal | Bootstrap |
| index.html | helpModal | Bootstrap |
| index.html | publishItemsModal | Bootstrap |
| index-variation.html | coverUploadModal | Bootstrap (.ib-modal, 500px standard) |
| index-variation.html | deleteConfirmModal | Bootstrap (.ib-modal .ib-modal-confirm, 420px confirmation) |
| index-variation.html | helpModal | Bootstrap (.ib-modal, 500px standard) |
| index-variation.html | publishItemsModal | Bootstrap (.ib-modal .modal-lg, 800px workspace) |
| item-bank.html | ss-confirm-modal | shared confirmation (.ib-modal-confirm) — reset, delete, replace script / regenerate images |
| item-bank.html | ss-scope-modal | shared form modal; bounded multi-select checklist dropdown |
| item-bank.html | ss-help-modal | shared informational modal |
| item-bank.html | ss-script-modal | shared 500px generation modal with five compact progress steps, closes on success; error Retry/Close |
| item-bank.html | abConfigModal | Bootstrap (.modal-lg, 800px) — opens the single `#ab-config-panel` node for editing settings when audio is Ready |
| item-bank.html | abRegenerateConfirmModal | Bootstrap (420px confirmation) — confirms resetting back to Configuration before regenerating |
| item-bank.html | abDiscardModal | Bootstrap (500px standard) — select lessons to discard audiobook data (+ simulated GCS deletion option) |
| item-bank.html | abPlayerModal | Bootstrap (.modal-lg, 800px) — dedicated audiobook player, transcript, speed/volume/language, and Export menu |
| item-bank.html | abUsageModal | Bootstrap (500px standard) |
| item-bank.html | imgPreviewModal | slide overlay |
| item-bank.html | advancedFiltersModal | Bootstrap (.modal-lg) — 12-field filter modal with bounded single/multi-select `.ib-checklist-dd` controls |
| item-bank.html | blGuidPickerModal | Bootstrap (1080px / 67.5rem bounded) — unified search/paste GUID picker with Lesson/Type filters and read-only Item Bank two-line rows |
| item-bank.html | blockLibraryModal | Bootstrap (.ib-modal-fullscreen) — fullscreen WYSIWYG content editor with Block Library gallery |
| item-bank.html | addItemFlowNoticeModal | Bootstrap (420px confirmation) — shows "Existing flow continues." for New item / Existing item |
| item-bank.html | addItemModal | Bootstrap |
| item-bank.html | itemCommentsModal | Bootstrap |
| item-bank.html | helpModal | Bootstrap |
| item-bank.html | bulkViewModal | Bootstrap |
| item-bank.html | exportImportSourceModal | Bootstrap (.ib-modal, 500px) — unified 2-tab Export / Edit (Edit source in new tab + Download .doc/.pdf) & Import (Saved doc); shared by Bulk Actions → Export and Lesson ⋮ |
| item-bank.html | editOutlineModal | Bootstrap (.ib-modal, 500px) — rename Lesson/Section (or title-only LO Objective/Sub-objective with Open in Editor hidden) |
| item-bank.html | removeOutlineModal | Bootstrap (.ib-modal .ib-modal-confirm, 420px) — confirm removal of Lesson/Section or LO Objective/Sub-objective |
| item-bank.html | confirmNumberingModal | Bootstrap (.ib-modal .ib-modal-confirm, 420px) — confirm numbering toggle for Lesson/Section |
| item-bank.html | quickFlashcardModal | Bootstrap (.ib-modal, 500px) — prefilled flashcard creation from text selection toolbar |
| item-bank.html | bulkAuditModal | Bootstrap |
| item-bank.html | bulkTechCheckModal | Bootstrap |
| item-bank.html | bulkDeleteConfirmModal | Bootstrap |
| item-bank.html | assignActivityModal | Bootstrap |
| item-bank.html | removeActivityConfirmModal | Bootstrap (.ib-modal .ib-modal-confirm, 420px) — shared 1-line confirmation (`ID:<GUID>`, `Cancel` / `Remove`) for Activity, EO, and LO chip removal |
| item-bank.html | addExamObjectiveModal | Bootstrap |
| item-bank.html | addBelowModal | Bootstrap |
| item-bank.html | itemAuthoringModal | Bootstrap |
| item-bank.html | itemAiFixModal | Bootstrap |
| item-bank.html | itemLogModal | Bootstrap |
| item-bank.html | assignItemModal | Bootstrap |
| item-bank.html | itemReAuditModal | Bootstrap |
| item-bank.html | removeItemModal | Bootstrap |
| item-bank.html | itemWorkflowModal | Dynamic native dialog |
| item-bank.html | Add existing item | Dynamic native dialog |
| item-bank.html | topicRemovalDialog | Dynamic native dialog |

Fullscreen presentation and the supplied reading-component library are content surfaces, so retain their own presentation.

Widths: compact removal confirmations; existing form/editor/preview widths retained. All share typography, header/footer spacing, controls, and action colors.

Lesson analysis configuration: dynamic native dialog (`lesson-analysis.js`), using shared platform controls with a responsive allocation summary.

Analyzed items uses a shared native dialog shell (`analyzed-items.js`) for single/bulk creation progress and results, and created-item preview. All use the platform modal styles.

Analyzed-item creation now starts from the inline creation brief. Settings are editable before creation and remain visible afterwards; the generated format is opened separately. Bulk creation reports individual successes, failures, and cancelled items.

- Slides playback is an inline workspace (not a modal); fullscreen retains the player session.
- Slides: `#ss-image-url-modal` — shared `.ib-modal` form, URL input, inline validation, Cancel and Add/Replace. Keep the existing image until validation succeeds.

- Videos: dynamic `#vs-studio-modal` — shared `.ib-modal.ib-modal-fullscreen` workspace for Open (create or edit), retains the listing underneath; wider Step 1 Visual source library with a shared native multi-file picker, upload limits and per-file contextual menu only (portaled into modal root while open), left source preview, central stable narration settings (including Smart trim), unified timestamped script input and progressive numbered sections for editable generated scene narration with read-only timings, Render MP4, Upload to GCP and Save video; previously unlocked sections remain visible, navigation scrolls in place and stale dependent output is removed; right workflow navigation and breakdown only (all six stages accessible for inspection, independently expandable and Expand all / Collapse all; execution remains gated, direct URL input only in Upload). Dynamic `#vs-preview-modal` — centered standard 800px `.ib-modal` for thumbnail playback only, no editor actions or extra details; X, Escape and backdrop close it and return focus. Dynamic `#vs-trim-modal` — shared centered 800px modal for non-destructive video trims and internal range removal, with a compact neutral preview with attached transport bar (Play/edited elapsed and total left, Mute right), timeline toolbar with labelled Undo and Reset, outlined retained filmstrip with adaptive source scale and a distinct playhead with contextual source-time readout, inline Start/End without a standalone duration, numeric/keyboard trim controls, contextual internal-cut actions, undo/reset, Cancel/Apply. Closing discards uncommitted edits and returns focus to the source file’s three-dot menu. Dynamic `#vs-crop-modal` — shared centered 800px modal for per-scene framing with one fixed-aspect interactive crop canvas, dimmed exterior, Fit/Fill, zoom, optional precise positioning, Reset and Cancel/Apply. Dynamic `#vs-confirm` — shared `.ib-modal.ib-modal-confirm`, used for Remove media, Regenerate narration, Stop operation, Attach demo confirmation and Save your progress? (Keep editing / Save and close; no discard). Close the studio only after the draft is durably saved; keep the previous attachment. Inline validation for media and GCP URL; compact inline progress, not a modal.
