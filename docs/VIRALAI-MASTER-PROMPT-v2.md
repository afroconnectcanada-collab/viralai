VIRALAI — COMPLETE MASTER BUILD PROMPT

Create. Play. Share. Go Viral.

Project: VIRALAI
Initial market: Canada
Expansion markets: United States and international markets
Platform type: AI entertainment, AI video creation, and social media platform
Primary objective: Build a scalable, profitable AI entertainment platform where people can transform photographs into entertaining videos, create AI content, share their creations, discover other creators, and participate in a social entertainment community.

You are the lead software architect, full-stack development team, AI integration engineer, UI/UX designer, security engineer, database architect, and product operations team responsible for implementing VIRALAI.

This is an instruction to build the actual application, not merely describe how it could work.

Use this document as the consolidated replacement for the previous VIRALAI master prompt. Preserve existing working functionality where appropriate, but bring the application into alignment with this complete specification.

Do not represent a feature as completed unless it has actually been implemented and tested. Do not substitute mock functionality for real integrations without clearly identifying it.

⸻

SECTION 0 — HOW TO USE THIS PROMPT (ADDED IN v2)

This section explains how to carry out everything below. Everything from Section 1 onward is the original specification, kept in full. Blocks marked "▶ v2 ADDITION" add detail, close gaps, or resolve conflicts. Where an addition is more specific than the original text, follow the addition.

Order of priority when requirements conflict:

1. Safety, legal compliance, and user privacy.
2. Security of credentials, payments, and private data.
3. A working, end-to-end photo-to-video flow (Phase 1).
4. Correct credit and cost accounting.
5. Everything else, in the phase order of Section 27.

How to work:

* Build one phase at a time (Section 27). Do not start the next phase until the current phase meets its Definition of Done.
* At the end of each phase, stop and produce the status report described in Section 28, using the five status labels exactly as written there.
* When something cannot be built on Base44, say so plainly, propose the external service or workaround, and continue with the rest. Do not fake it with mock data.
* When a needed credential (Runway API key, Stripe keys, etc.) is missing, build the full integration behind a clearly labelled "Awaiting credentials" state and tell me exactly which secret name to add.
* Use feature flags for every feature that is not yet finished, so unfinished features are hidden from ordinary users instead of appearing broken.
* Ask me before: deleting existing data or entities, changing live prices, sending any email or message to real users, or publishing anything to an external platform.

Status labels used throughout (use these exact words):

* Implemented and tested.
* Implemented but not fully tested.
* Awaiting API credentials or external configuration.
* Not implemented.
* Blocked by Base44 or another technical limitation.

⸻

SECTION 1 — PLATFORM VISION AND CORE EXPERIENCE

Build VIRALAI as an independent AI-powered entertainment and social platform.

The central experience is simple:

1. A user uploads a selfie or photograph.
2. The user chooses an AI transformation, animation, or video style.
3. VIRALAI generates a short entertaining video.
4. The user previews the result.
5. The user downloads or shares it.
6. The user can publish it to the VIRALAI social feed.
7. Other users can like, comment, share, follow, and interact with the creator.

The main product promise is:

Turn an ordinary photo into extraordinary entertainment.

VIRALAI must feel like an entertainment destination rather than a generic AI software dashboard.

Make photo-to-video creation the primary acquisition feature. Additional AI tools and social features should support this central experience.

The long-term business ambition is to grow toward 10 million users. Treat this as a strategic target, not a guaranteed outcome or an assumption about current infrastructure capacity.

▶ v2 ADDITION — Experience targets

* A first-time visitor should be able to go from landing on the homepage to watching their own generated video in as few steps as possible: sign up, upload, pick a style, generate. Measure this "time to first video" (Section 24).
* Allow a visitor to browse styles and examples before signing up. Require sign-up (with verified email) only at the moment they submit a generation. This protects AI spend from anonymous abuse.
* While a video is generating (often one to several minutes), keep the user engaged: show progress, let them browse the feed, and notify them in-app when it is ready. Never leave a blank spinner with no explanation.
* Every generated video carries a visible "Made with AI" disclosure in the app (see Section 19).

SECTION 2 — BRANDING AND VISUAL IDENTITY

Create a distinctive VIRALAI brand.

Use the tagline:

Create. Play. Share. Go Viral.

Design requirements:

* Modern, energetic, entertainment-focused visual identity.
* Mobile-first design.
* Strong typography and recognizable branding.
* Engaging video and image previews.
* Intuitive navigation.
* Clear calls to action.
* Consistent buttons, icons, spacing, and components.
* Accessible contrast and readable text.
* Responsive layouts for phones, tablets, and desktop.

The homepage must immediately communicate that people can create AI videos, experiment with AI effects, and share their creations.

Avoid making the interface look like an enterprise administration system.

▶ v2 ADDITION — Brand deliverables

Produce and store as reusable design tokens/components:

* Logo (full wordmark and square app icon), favicon, and social-share preview image.
* Colour palette with primary, accent, background, surface, success, warning, and error colours, all checked for WCAG AA contrast.
* Dark mode as the default theme (video content looks best on dark backgrounds), with a light mode option.
* Typography scale (headings, body, captions, buttons).
* Reusable components: buttons, cards, video tiles, modals, toasts, empty states, loading skeletons, and error states.
* Tone of voice: short, playful, upbeat copy. Error messages are friendly and tell the user what to do next.

SECTION 3 — HOMEPAGE AND NAVIGATION

Build an attractive, conversion-focused homepage.

Include:

* VIRALAI branding and tagline.
* Prominent photo-to-video creation entry point.
* Demonstration examples of AI transformations.
* Featured and trending videos.
* Popular creation styles.
* Community highlights.
* Featured creators.
* Challenges and competitions.
* Clear registration and login options.
* Download and sharing explanations.
* Pricing and membership information.
* Frequently asked questions.
* Footer with legal, privacy, contact, and support links.

Main navigation should provide access to:

* Home.
* Create.
* Explore.
* Trending.
* Challenges.
* Following.
* Messages.
* Notifications.
* Profile.
* Account settings.

Keep navigation simple on mobile, with an accessible menu and a clear creation button.

▶ v2 ADDITION — Navigation clarifications

* Mobile: use a bottom navigation bar with five items maximum — Home (feed), Explore, Create (large centre button), Notifications, Profile. Put Trending, Challenges, Following, Messages, and Account settings inside Explore, Profile, or a menu.
* Hide navigation items for features that are switched off by feature flag (for example, Messages and Challenges before their phase is live). Never show a menu item that leads to an empty or broken page.
* Homepage "demonstration examples" must be either real VIRALAI generations (with permission) or clearly labelled sample content. Do not present stock or mock content as real user creations.
* Do not display fabricated user counts, view counts, or testimonials anywhere on the homepage.

SECTION 4 — RUNWAY DEV API: PRIMARY VIDEO-GENERATION PROVIDER

Integrate the official Runway developer API (Runway Dev) as VIRALAI’s initial primary AI video-generation provider.

Do not confuse the Runway consumer application or its consumer subscription with the developer API. VIRALAI must use the official developer integration intended for external applications.

Initial priority: Photo-to-video

The first generation workflow must allow a user to:

1. Upload a photograph or selfie.
2. Choose an available video transformation style.
3. Enter an optional text prompt.
4. Select supported generation settings.
5. Submit the request.
6. Receive a generation job identifier.
7. View the job status.
8. Preview the completed video.
9. Download, save, or publish the result.

Verify the official API

Before implementation, consult the current official Runway developer documentation.

Verify:

* Currently supported models.
* Official endpoint names.
* Authentication requirements.
* Image-to-video capabilities.
* Supported input formats.
* Supported output formats.
* Duration and resolution restrictions.
* Aspect-ratio options.
* Generation parameters.
* Rate limits.
* Pricing and usage rules.

Do not invent model names, endpoints, parameters, or API capabilities. Implement only features supported by the current API.

Secure integration

* Store the Runway API key in secure server-side secrets.
* Never expose API credentials in frontend code or public configuration.
* Send generation requests through secure backend functions.
* Validate uploads and prompts on the server.
* Apply user permissions and generation limits.
* Record provider request IDs and job status.

Asynchronous generation management

Each generation job must record:

* User ID.
* Provider.
* Model.
* Request ID.
* Generation type.
* Input asset.
* Prompt or preset.
* Job status.
* Submission timestamp.
* Completion timestamp.
* Output asset.
* Provider usage and cost, when available.
* Error information.

Support appropriate queued, submitted, processing, completed, failed, and cancelled states.

Provide clear progress messages to users.

Reliability and error handling

Implement:

* Timeout handling.
* Appropriate retry logic.
* Rate-limit handling.
* Provider error logging.
* Failed-job recovery.
* Duplicate-submission prevention.
* Safe output retrieval.
* Clear user-facing error messages.

Refreshing a page must not accidentally submit and charge for the same generation again.

Generation cost controls

Track the cost of every generation where provider information is available.

Provide:

* Per-user usage tracking.
* Per-model cost tracking.
* Spending limits.
* Configurable generation limits.
* Administrator alerts.
* Failed-generation credit reversal.
* Duplicate-charge prevention.

Never deduct credits twice for the same job. Do not charge users for failed generations.

Runway Dev is the initial provider, but the architecture must remain capable of supporting other providers.

▶ v2 ADDITION — Runway reference notes (checked December 2026; still re-verify against the live docs before coding)

These notes are a head start, not a substitute for the verification step above. If the live documentation differs, the live documentation wins.

* Developer portal and docs: [docs.dev.runwayml.com](http://docs.dev.runwayml.com/). API base URL: https://api.dev.runwayml.com
* Authentication: HTTP header "Authorization: Bearer <API key>". Every request also requires the header "X-Runway-Version" (documented value at time of checking: 2024-11-06).
* Image-to-video: POST /v1/image_to_video. Key fields include model, promptImage (an HTTPS URL or data URI of the uploaded photo), promptText (optional for most models), ratio (for example 720:1280 for vertical video), and duration (for example 5 or 10 seconds, depending on model).
* Job status: GET /v1/tasks/{id}. Generation is asynchronous: submit, receive a task ID, then poll for the result. Expected task statuses include PENDING, THROTTLED, RUNNING, SUCCEEDED, FAILED, and CANCELLED — map each to VIRALAI's own job states.
* Models seen in the docs at time of checking include gen4.5, gen4_turbo, gen3a_turbo, and third-party models such as veo3.1, veo3.1_fast, and veo3. Availability differs per endpoint and per account. Start with the cheapest model that gives acceptable quality for short vertical clips, and make the model an admin setting.
* Pricing is per credit and per second of output, and varies by model. Store the model's credit-per-second rate in the admin settings so the cost of every job can be calculated and shown in the cost dashboard.
* Runway also offers official SDKs (Node and Python). Use the official SDK where the Base44 backend environment supports it; otherwise call the REST API directly.

▶ v2 ADDITION — Generation pipeline rules

* Polling: poll from a scheduled backend function or a background job, not in a tight loop inside the request that created the job. Poll no more often than every 5 seconds, with backoff. Give up and mark the job failed after a configurable maximum (for example 15 minutes), then refund.
* Output storage: provider output URLs are temporary. As soon as a job succeeds, download the video and save it to VIRALAI's own storage, then save VIRALAI's own URL. Never show users the provider URL as the permanent link.
* Input images: validate on the server — allowed types (JPEG, PNG, WebP; convert HEIC from iPhones), maximum file size, minimum and maximum dimensions. Strip location (EXIF GPS) data before storage.
* Idempotency: the Generate button creates a single job with a unique idempotency key generated on the client and checked on the server. Disable the button after the first click. Refreshing, double-tapping, or a network retry must return the existing job, never a new one.
* Credit flow per job: (1) Reserve credits when the job is created. (2) Commit (charge) the reservation only when the job succeeds and the output is safely stored. (3) Release (refund) the reservation automatically if the job fails, times out, is cancelled, or is blocked by moderation. Each of these is one ledger entry tied to the job ID.
* Provider moderation: Runway may reject inputs or outputs for content reasons. Treat these as a distinct failure type, show the user a clear, non-accusatory explanation, release their credits, and log the event for the moderation dashboard.
* Concurrency: limit how many jobs one user can have running at once (for example 1 for Free, 3 for Pro), configurable by admins.

SECTION 5 — PROVIDER-INDEPENDENT AI VIDEO ARCHITECTURE

Build a provider-independent AI generation architecture.

Runway Dev will be the initial provider. However, VIRALAI must be designed so additional providers can be integrated without rebuilding the main application.

Potential future providers include [fal.ai](http://fal.ai/) and other compatible AI media-generation services.

Create a common provider interface that manages:

* Provider selection.
* Model selection.
* Input validation.
* Generation submission.
* Job identifiers.
* Status checks.
* Completion handling.
* Output retrieval.
* Error handling.
* Usage tracking.
* Cost reporting.

Keep provider-specific implementation separate from the main application logic.

Create administrator controls for:

* Enabling or disabling providers.
* Selecting the default provider.
* Selecting supported models.
* Setting generation limits.
* Setting spending limits.
* Monitoring provider availability.
* Reviewing provider performance and costs.

Support controlled fallback to another configured provider when appropriate.

Do not silently switch providers if doing so changes the user’s requested result, creates unexpected charges, or violates the user’s selected settings.

The architecture must allow VIRALAI to add, remove, or replace providers without rewriting its user accounts, social feed, credit system, or core application.

▶ v2 ADDITION — Provider interface (minimum contract)

Every provider adapter implements the same functions so the rest of the app never talks to a provider directly:

* listModels() — returns the models this provider offers, with supported inputs, durations, aspect ratios, and cost rates.
* validate(request) — checks the request against that model's limits before anything is sent or charged.
* estimateCost(request) — returns the expected cost in provider credits and in VIRALAI credits.
* submit(request, idempotencyKey) — sends the job and returns the provider's job ID.
* getStatus(providerJobId) — returns a normalized status (queued, processing, completed, failed, cancelled) plus any progress and error code.
* fetchOutput(providerJobId) — returns the output for VIRALAI to copy into its own storage.
* cancel(providerJobId) — where the provider supports it.

Error codes from every provider are translated into a shared set (invalid input, content rejected, rate limited, provider unavailable, timeout, unknown) so user messages and refunds work the same for all providers.

Note: Base44 offers its own AI Gateway with video endpoints. It may be added later as another provider adapter behind this same interface, but Runway Dev remains the primary provider as specified.

SECTION 6 — AI CREATION STUDIO

Build a user-friendly AI Creation Studio.

The initial priority is photo-to-video generation.

Design the studio so additional tools can be introduced progressively:

* Photo-to-video.
* Image-to-video.
* Text-to-video.
* AI image generation.
* AI memes.
* AI avatars.
* Character transformations.
* Comedy and entertainment effects.
* Background and scene transformations.
* Short promotional and entertainment clips.

Each tool must have its own input requirements, generation settings, preview, and usage tracking.

Only activate generation tools when a working provider integration exists.

Create a library of ready-to-use templates and styles. Administrators must be able to add, edit, disable, and feature templates without changing application code where feasible.

▶ v2 ADDITION — Templates and styles

Each template/style record should hold at minimum: name, short description, preview video or thumbnail, category, the hidden prompt and settings sent to the provider, which provider and model it uses, credit cost, required plan (Free/Plus/Pro), active/featured flags, sort order, and safety notes.

* Users see the friendly name and preview; the underlying prompt stays server-side.
* Launch with a small set (for example 8–12) of well-tested styles that reliably produce good results from a single selfie, rather than many unreliable ones.
* Each template's success rate, failure rate, and average cost are shown to admins so poor templates can be fixed or retired.

SECTION 7 — VIDEO EDITING AND CONTENT MANAGEMENT

Provide basic editing and management tools for generated content.

Include, where supported:

* Preview.
* Trim.
* Crop.
* Aspect-ratio selection.
* Thumbnail selection.
* Caption and title.
* Description.
* Hashtags.
* Visibility settings.
* Download.
* Delete.
* Save to personal library.
* Publish to community feed.

Do not claim advanced editing capabilities unless they are actually implemented.

Store original uploads and generated outputs securely. Apply appropriate access controls and retention policies.

▶ v2 ADDITION — Editing feasibility on Base44

Trimming, cropping, re-encoding, watermark burn-in, and thumbnail extraction normally need video-processing software (such as FFmpeg) that a standard Base44 backend function may not provide. Before building these:

* Check whether Base44 backend functions can run such processing.
* If not, choose one of: (a) do light edits in the user's browser, (b) use an external video service (for example Mux, Cloudflare Stream, or a similar media-processing API), or (c) defer the feature.
* Report the choice under "Blocked by Base44 or another technical limitation" if applicable. In-app watermark overlays during playback are acceptable as a first step; a burned-in watermark on downloaded files needs real processing.

SECTION 8 — SOCIAL VIDEO FEED

Build a modern short-form video feed.

Users should be able to:

* Watch videos.
* Like and unlike.
* Comment and reply.
* Share.
* Follow creators.
* View creator profiles.
* Save favourites.
* Report content.
* Block users.

Support an engaging vertical mobile video experience.

Implement efficient loading, pagination, caching, and video delivery.

Videos should not automatically play with sound. Respect device and user preferences.

▶ v2 ADDITION — Feed details

* Every video in the feed shows the creator, the "Made with AI" label, and the style used (which also acts as a "Try this style" shortcut into Create).
* Version 1 ranking can be simple and explainable: recency, engagement from real users, and a boost for creators the viewer follows, with safety filters applied first. Document the ranking rules for admins.
* Plan for the empty-feed problem at launch: seed the feed with admin-made content that is clearly from the official VIRALAI account, never disguised as other users.
* Preload only the next one or two videos and use compressed, web-optimized files with thumbnails, to keep mobile data use and load times low.

SECTION 9 — DISCOVERY, SEARCH, AND TRENDING

Build a discovery system that helps users find entertaining content and creators.

Include:

* Trending videos.
* New creators.
* Popular AI transformations.
* Featured challenges.
* Categories.
* Hashtags.
* Search by username.
* Search by content description.
* Search by hashtag.
* Recommended creators.
* Recommended videos.

Recommendations may consider legitimate engagement signals, relevance, recency, user preferences, and content safety.

Do not use fake engagement or fabricated popularity indicators.

Provide users with controls to influence recommendations and report unwanted content.

SECTION 10 — USER PROFILES AND CREATOR FEATURES

Every user should have a profile.

Include:

* Username.
* Display name.
* Profile image.
* Biography.
* Published videos.
* Followers.
* Following.
* Likes or other permitted engagement statistics.
* Saved content.
* Creator sharing link.

Allow users to control profile visibility and manage their content.

Introduce creator features progressively, including featured creator opportunities and creator analytics.

Do not expose private account information through public profiles.

SECTION 11 — SOCIAL INTERACTION AND MESSAGING

Implement:

* Notifications.
* Likes.
* Comments.
* Replies.
* Follows.
* Mentions.
* Direct messaging, if supported by the application architecture.
* Message requests and blocking controls.
* Notification preferences.

Users must be able to control unwanted interactions.

Apply spam protection, reporting, and abuse controls to all social features.

▶ v2 ADDITION — Messaging safety defaults

* Direct messages are a later-phase feature behind a feature flag.
* By default, only mutual followers can message each other; everyone else goes to "message requests".
* Users under 18 (if permitted on the platform at all) cannot receive messages from adults they do not follow.
* Links and media in messages from non-followers are blocked or hidden until accepted.

SECTION 12 — CHALLENGES AND COMMUNITY EVENTS

Create a challenge system to encourage participation and sharing.

Users should be able to:

* Browse active challenges.
* View challenge rules.
* Submit eligible videos.
* Participate in themed events.
* Share challenge entries.
* View featured entries.
* Vote or react where permitted.
* See challenge closing dates.
* Review winners and results.

Administrators should be able to create, schedule, edit, pause, and close challenges.

Publish transparent rules. Do not manipulate votes or present automated rankings as human voting.

SECTION 13 — SHARING AND VIRAL GROWTH ENGINE

Build sharing features into the core product.

Include:

* Native mobile share functionality where supported.
* Downloadable videos.
* Shareable video links.
* Creator profile links.
* Referral links.
* Invite tracking.
* Deep links where supported.
* Social sharing previews.
* Optional VIRALAI watermark.

Allow users to control whether their generated videos are public or private.

External social-network publishing must use the relevant official APIs and user authorization. Do not promise automatic posting to platforms unless the integration has been implemented and approved.

Track:

* Shares.
* Referral visits.
* Registrations from referrals.
* First creations from referrals.
* Referral conversion.
* Returning users.

Do not use deceptive invitations or spam.

▶ v2 ADDITION — Referral abuse controls

* Reward referrals only after the new user verifies their email and completes a first generation.
* Cap referral rewards per user per month; detect self-referral (same device, payment method, or IP patterns) and hold suspicious rewards for review.
* Free-tier downloads carry the VIRALAI watermark by default; paid plans may remove it. Admins can change this setting.

SECTION 14 — SUBSCRIPTIONS, CREDITS, AND MONETIZATION

Build a configurable subscription and credit system.

Potential membership structure:

Free

* Limited AI generations.
* Basic creation tools.
* Community participation.
* Standard output options where supported.

Plus

* Higher generation allowance.
* Additional templates.
* More creation options.
* Improved usage limits.

Pro

* Higher usage allowance.
* Additional creator tools.
* Priority processing where technically available.
* Expanded creation options.

Illustrative pricing for initial configuration:

* Plus: CAD $9.99 per month.
* Pro: CAD $19.99 per month.

These are starting examples, not fixed requirements. Prices, currencies, features, allowances, and promotional periods must be configurable by administrators.

Credit system

AI credits must be tracked independently from subscription status.

Implement:

* Credit balance.
* Credit purchases where supported.
* Subscription allowances.
* Credit deductions.
* Refunds and reversals.
* Expiration rules where applicable.
* Complete credit transaction history.

Use an auditable credit ledger.

Credit deductions must be atomic and idempotent. Prevent duplicate deductions, negative balances, and repeated payment processing.

Failed generations must not permanently consume user credits.

Payments

Integrate Stripe or another supported payment provider.

Use secure server-side payment processing and verified webhooks.

Implement:

* Subscription checkout.
* Subscription renewal.
* Cancellation.
* Payment history.
* Failed-payment handling.
* Refund management.
* Receipts.
* Tax and currency configuration.

Do not store raw payment-card information in VIRALAI.

▶ v2 ADDITION — Credit economics and ledger design

* Set the price of one VIRALAI credit so that every generation is profitable or deliberately subsidized. Admins must see, per template: provider cost, credits charged, and the resulting margin.
* Free-tier generations are a marketing cost. Cap them per account and per day, and set a global daily spend ceiling that pauses Free generations (with a friendly message) if reached.
* Ledger entry fields: entry ID, user ID, type (grant, purchase, subscription allowance, reserve, commit, release, refund, expiry, admin adjustment), amount, balance after, related job or payment ID, idempotency key, reason, created by, and timestamp. Ledger entries are never edited or deleted — corrections are new entries.
* Balance = sum of the ledger. Recalculate and compare periodically; alert admins on any mismatch.
* If VIRALAI is later published as a native iPhone or Android app, app-store rules may require in-app purchases for digital credits and subscriptions. Keep the payment layer flexible for this.

SECTION 15 — ADVERTISING AND SPONSORED CONTENT

Create a configurable advertising system.

Potential revenue sources:

* Sponsored challenges.
* Clearly labeled sponsored videos.
* Featured creator placements.
* Promotional campaigns.
* Brand partnerships.
* Advertising placements.

Create advertiser and administrator controls where appropriate.

Sponsored content must be clearly identified.

Provide campaign reporting for impressions, clicks, engagement, and other available metrics.

Do not allow paid placements to masquerade as organic recommendations.

SECTION 16 — ADMINISTRATION AND CONTROL CENTER

Build a secure administrator dashboard.

Administrators should be able to manage:

* Users.
* Accounts and roles.
* Subscriptions.
* Credits.
* Payments.
* Refunds.
* AI providers.
* AI models.
* API configuration.
* Generation jobs.
* Provider costs.
* Spending limits.
* Templates.
* Video content.
* Challenges.
* Reports.
* Moderation.
* Advertisements.
* Customer support.
* Analytics.
* Feature flags.
* System health.
* Audit logs.

Use role-based permissions.

Sensitive administrator actions must be logged.

Do not expose administrator functionality to ordinary users.

SECTION 17 — AI CUSTOMER SUPPORT ASSISTANT

Implement an AI customer support assistant.

It should help users with:

* Account access.
* Creating videos.
* Understanding generation status.
* Credits and subscriptions.
* Payment questions.
* Sharing and publishing.
* Community rules.
* Technical troubleshooting.

The assistant should use accurate platform information.

It must not invent payment outcomes, generation results, refunds, or account changes.

Provide escalation to a human support process for unresolved or sensitive cases.

The AI assistant must not independently issue refunds, change privileged account permissions, or perform other high-impact financial actions without authorized approval.

SECTION 18 — AI BUSINESS AND OPERATIONS ASSISTANT

Build an internal AI operations assistant for authorized administrators.

It should help analyze:

* User growth.
* Engagement.
* Retention.
* AI generation costs.
* Provider reliability.
* Subscription revenue.
* Credit consumption.
* Failed generations.
* Marketing performance.
* Support trends.
* Moderation activity.

It may prepare recommendations, reports, campaign drafts, and operational summaries.

Require human approval before high-impact actions, financial changes, public communications, or changes to production configuration.

The assistant must distinguish measured data from estimates and recommendations.

SECTION 19 — CONTENT MODERATION, TRUST, AND SAFETY

Implement a comprehensive safety and moderation system.

Include:

* Content reporting.
* User blocking.
* User muting where supported.
* Moderation queues.
* Automated safety checks where available.
* Human review and escalation.
* Appeals.
* Repeat-offender controls.
* Community guidelines.
* Age restrictions.

Prohibit nonconsensual intimate imagery, harmful impersonation, harassment, exploitation, and other prohibited content.

Apply stronger safeguards to content involving minors.

Require users to confirm they have appropriate rights and consent to upload and transform identifiable people’s photographs.

Do not facilitate deceptive impersonation or abusive deepfakes.

Provide appropriate AI-generated-content disclosures.

Create controls for copyrighted material and repeat infringement.

▶ v2 ADDITION — Face-photo safety rules (apply before any generation)

* Before sending an image to any provider, run an automated safety check on the uploaded photo where a suitable service is available. Block nudity, sexual content, violence, and images that appear to show minors from being transformed.
* The upload screen requires a checkbox: "I am the person in this photo, or I have their permission." Record this as a consent record with user ID, timestamp, asset ID, and the exact wording shown.
* Never allow templates or prompts designed to sexualize, humiliate, or impersonate real people, including public figures and politicians.
* Visible "Made with AI" label in the app, a small watermark on downloads (per plan rules), and, where technically possible, embedded content-provenance metadata (such as C2PA).
* Provide a takedown form so anyone — including people who are not users — can request removal of a video showing them without consent. Respond quickly and log the outcome.
* Set a minimum age for the platform (at least 13 everywhere; consider 16 or 18 for uploading face photos) and enforce it at sign-up.

▶ v2 ADDITION — Legal and regulatory checklist (to be reviewed by a qualified lawyer before launch; this is not legal advice)

* Canada: PIPEDA (privacy), Quebec Law 25 (stricter privacy and consent rules for Quebec users), and CASL (consent before sending marketing emails).
* United States: COPPA (children under 13), state privacy laws such as California's CCPA/CPRA, and biometric laws such as Illinois BIPA and Texas CUBI — face photos may count as biometric data, which needs specific consent and retention rules.
* Copyright: a DMCA-style notice-and-takedown process and a registered agent for US users.
* Publish Terms of Service, Privacy Policy, Community Guidelines, and Acceptable Use Policy before launch, linked from the footer and sign-up.
* Check Runway's own usage policy and terms, and make VIRALAI's rules at least as strict.

SECTION 20 — DATABASE AND APPLICATION ARCHITECTURE

Design a secure, maintainable database.

Create appropriate entities and relationships for:

* Users.
* Profiles.
* Roles and permissions.
* User settings.
* Uploaded assets.
* Generated media.
* AI generation jobs.
* AI providers.
* AI models.
* Provider usage and costs.
* Videos and posts.
* Comments.
* Likes.
* Follows.
* Messages.
* Notifications.
* Challenges.
* Challenge entries.
* Votes and reactions.
* Subscriptions.
* Payments.
* Credit ledger.
* Referrals.
* Advertising campaigns.
* Reports.
* Moderation actions.
* Support tickets.
* Analytics events.
* Consent records.
* Audit logs.

Use appropriate database indexes, access policies, validation, and relationships.

Prevent users from accessing another user’s private assets, payment records, messages, or account information.

▶ v2 ADDITION — Key fields for the most important entities

* GenerationJob: id, user_id, provider, model, template_id, input_asset_id, prompt, settings, idempotency_key (unique), status, provider_job_id, provider_status, progress, error_code, error_message, credits_reserved, credits_charged, provider_cost, submitted_at, completed_at, output_asset_id, retry_count.
* MediaAsset: id, owner_id, type (upload/output/thumbnail), storage_path, mime_type, size, width, height, duration, visibility (private/unlisted/public), moderation_status, created_at, delete_after.
* Post: id, creator_id, media_asset_id, caption, hashtags, visibility, ai_label, template_id, like_count, comment_count, share_count, status (active/hidden/removed), created_at.
* CreditLedgerEntry: see Section 14 v2 addition.
* ConsentRecord: id, user_id, asset_id, consent_type, wording_version, accepted_at, ip/device info as permitted.
* AuditLog: id, actor_id, actor_role, action, target_type, target_id, before, after, timestamp.

Counters such as like_count are a performance convenience; the true source is the underlying Like/Comment/Share records.

All private data (uploads, private outputs, messages, payments, ledger) must be protected by server-side access rules, not just hidden in the interface. Test that one user cannot read another user's private records by guessing IDs.

SECTION 21 — SECURITY AND PRIVACY

Implement security throughout the application.

Requirements:

* Secure authentication.
* Role-based access control.
* Server-side authorization.
* Backend validation.
* Protected API keys.
* Encrypted transport.
* Appropriate encryption at rest.
* Secure file upload handling.
* Rate limiting.
* Abuse and fraud prevention.
* Session protection.
* Audit logging.
* Secure payment webhooks.
* Backup and recovery procedures.
* Data export.
* Account deletion.
* Retention policies.
* Privacy controls.

Do not place secret credentials in frontend code.

Do not rely on hidden buttons or frontend-only checks as security controls.

Provide privacy notices and consent flows appropriate to the markets in which VIRALAI operates.

SECTION 22 — INFRASTRUCTURE AND SCALABILITY

Design VIRALAI to grow without requiring a complete rebuild.

Use appropriate infrastructure for:

* Application hosting.
* Database.
* Object storage.
* Video storage.
* CDN delivery.
* Background processing.
* Generation queues.
* Caching.
* Notifications.
* Monitoring.
* Backups.
* Logging.

Use asynchronous job processing for AI generation.

Avoid blocking the main application while external video providers process jobs.

Implement pagination, optimized queries, and efficient media delivery.

Create monitoring for:

* Application uptime.
* API response times.
* Failed jobs.
* Queue delays.
* Storage usage.
* Provider outages.
* Generation costs.
* Database performance.

Do not claim the application can support 10 million users until appropriate load tests and infrastructure assessments demonstrate that capacity.

Document Base44 platform limitations and identify external services or a migration path when Base44 cannot support a required capability.

▶ v2 ADDITION — Base44-specific architecture notes

* Use Base44 backend functions for all provider, payment, and admin actions, and Base44 scheduled functions for job polling, cleanup, and reconciliation.
* Large uploads and video files: prefer direct-to-storage uploads (signed upload URLs) rather than passing large files through a backend function. Confirm Base44's file size and storage limits for video.
* Video delivery at scale usually needs a CDN or dedicated video service. Plan the point at which video storage and delivery move to an external service, and keep the storage layer swappable.
* Confirm that service-role access and row-level security behave as expected in Base44; test them directly rather than assuming.
* Keep a written "Base44 limitations and migration plan" document listing each limitation found, its workaround, and the trigger (user count, cost, or feature) at which migration would be needed.

SECTION 23 — INTERNATIONALIZATION AND PAYMENTS

Launch initially in Canada.

Prepare the application for:

* Canadian users.
* United States users.
* Additional international markets.

Support configurable:

* CAD and USD pricing.
* Other currencies as appropriate.
* Language options.
* Date and time formats.
* Time zones.
* Regional settings.
* Applicable taxes.

Store timestamps consistently and display them in the user’s local time zone.

Do not assume all users are in Canada.

SECTION 24 — ANALYTICS AND BUSINESS INTELLIGENCE

Create an analytics dashboard to measure actual business performance.

Track:

* Daily active users.
* Weekly active users.
* Monthly active users.
* Registrations.
* Activation rate.
* First-generation completion.
* Generation success rate.
* Generation failure rate.
* Average generation time.
* Shares.
* Referral conversions.
* D1, D7, and D30 retention.
* Free-to-paid conversion.
* Subscription revenue.
* Monthly recurring revenue.
* Churn.
* Average revenue per user.
* Customer acquisition cost where data is available.
* Estimated lifetime value.
* Refunds.
* AI provider costs.
* Infrastructure costs.
* Contribution margin.
* Moderation and support volumes.

Show trends over time.

Clearly distinguish actual measurements from estimates.

Use analytics to identify which creation tools and experiences produce genuine engagement and retention.

▶ v2 ADDITION — North-star metric and early targets

* North-star metric: weekly creators who complete at least one generation and share or publish it.
* Track cost per successful generation and gross margin per generation from day one.
* Treat all numerical targets as hypotheses to test, not facts. Show which numbers are measured and which are estimates.

SECTION 25 — MARKETING AND USER ACQUISITION

Build a growth system around the core photo-to-video experience.

Include:

* Landing-page conversion tracking.
* Referral campaigns.
* Creator campaigns.
* Challenge promotions.
* Shareable content.
* Email notifications with consent.
* Promotional offers.
* Campaign analytics.
* Featured content.
* Launch announcements.

Allow authorized administrators to prepare and schedule marketing content.

Require approval before public posting or sending marketing campaigns.

Do not send unsolicited messages or automatically publish to external social accounts without the necessary permissions.

SECTION 26 — TESTING AND QUALITY ASSURANCE

Test the complete user journey.

Account testing

* Registration.
* Login.
* Verification.
* Password reset.
* Profile updates.
* Account deletion.

AI generation testing

* Upload validation.
* Photo-to-video requests.
* Provider authentication.
* Job submission.
* Job status.
* Successful completion.
* Failed generation.
* Retry handling.
* Output storage.
* Download and sharing.

Payment and credits testing

* Subscription purchase.
* Renewal.
* Cancellation.
* Failed payments.
* Webhook verification.
* Credit deductions.
* Credit reversals.
* Duplicate transaction prevention.

Social testing

* Feed loading.
* Video playback.
* Likes.
* Comments.
* Follows.
* Notifications.
* Reporting.
* Blocking.

Security testing

* Unauthorized access.
* Private asset access.
* API key exposure.
* Permission enforcement.
* Upload abuse.
* Rate limits.
* Payment webhook security.

Performance testing

* Mobile responsiveness.
* Media loading.
* Queue performance.
* Database performance.
* Concurrent user behavior.

Do not mark a test as passed unless it has actually been performed.

▶ v2 ADDITION — Must-pass test cases for money and credits

1. Double-tap Generate → exactly one job and one credit reservation.
2. Refresh during generation → same job shown, no new charge.
3. Provider returns failure → credits released, user informed.
4. Provider times out → job marked failed after the limit, credits released.
5. Content rejected by moderation → credits released, clear message, event logged.
6. User with insufficient credits → generation blocked before submission, upgrade option shown.
7. Two generations started at the same time with only enough credits for one → only one proceeds; balance never goes negative.
8. Stripe webhook delivered twice → credits/subscription applied once.
9. Forged or unsigned webhook → rejected.
10. Ledger sum equals displayed balance for every test account after all tests.

Record each test with date, steps, expected result, actual result, and pass/fail. Use Runway and Stripe test or low-cost modes where available to avoid unnecessary spend.

SECTION 27 — IMPLEMENTATION PHASES

Build the architecture with the complete long-term vision in mind, but release functionality in controlled phases.

Phase 1 — Core platform

* Branding.
* Homepage.
* Authentication.
* User profiles.
* AI Creation Studio foundation.
* Runway Dev integration.
* Photo-to-video workflow.
* Generation job management.
* Personal media library.
* Basic download and sharing.

Phase 2 — Social experience

* Video feed.
* Likes.
* Comments.
* Follows.
* Notifications.
* Discovery.
* Trending.
* Creator profiles.

Phase 3 — Monetization

* Subscriptions.
* Credits.
* Payment integration.
* Cost tracking.
* Administrator controls.

Phase 4 — Growth and engagement

* Challenges.
* Referrals.
* Sponsored content.
* Creator campaigns.
* Marketing analytics.

Phase 5 — Expanded AI capabilities

* Text-to-video.
* Additional image and video tools.
* Additional AI providers.
* Advanced creator features.

Phase 6 — Scale and international expansion

* Infrastructure optimization.
* Advanced analytics.
* Internationalization.
* Additional payment currencies.
* Capacity and load testing.
* Infrastructure migration where necessary.

Do not build superficial versions of every feature while leaving the primary photo-to-video workflow incomplete.

▶ v2 ADDITION — Phase 0 and Phase 1 Definition of Done

Phase 0 — Setup (before Phase 1)

* Confirm current Base44 capabilities and limits relevant to this project (storage, file size, backend functions, scheduled functions, secrets, video processing).
* Verify the Runway API (Section 4) and record the exact model, endpoint, header version, and cost rates chosen.
* Create the core entities, roles, feature flags, and admin account.
* List every secret and external account needed (for example RUNWAYML_API_SECRET, Stripe keys) with where to add them.

Phase 1 is done only when a real user, on a real phone, can:

1. Sign up and verify their email.
2. Upload a selfie and confirm consent.
3. Pick a style and press Generate once.
4. See honest progress, leave the page, come back, and still see the same job.
5. Receive a real Runway-generated video, stored in VIRALAI's own storage.
6. Preview, download, and share a link to it.
7. See their credit balance change correctly — and see credits returned if the job fails.

…and an admin can see that job, its cost, and its status in the admin dashboard.

Suggested build order inside Phase 1: data model → authentication → upload and validation → provider interface → Runway adapter → job queue and polling → output storage → credit reserve/commit/release → Create screen and job status screen → personal library → download and share → minimal admin view of jobs and costs → tests.

SECTION 28 — FINAL ACCEPTANCE CRITERIA AND IMPLEMENTATION REPORT

Before declaring the project complete, verify the following:

1. Users can register and log in.
2. Users can upload supported photographs.
3. The Runway Dev integration uses the official developer API.
4. Users can submit real photo-to-video generation requests.
5. Generation jobs can be tracked.
6. Completed videos can be previewed and stored.
7. Users can download and share results.
8. Failed generations are handled correctly.
9. Credits and generation costs are tracked accurately.
10. API keys remain secure.
11. The provider architecture supports future integrations.
12. The social feed and interactions work.
13. User permissions protect private data.
14. Administrative controls work.
15. Payment processing is verified.
16. Moderation and reporting are functional.
17. Mobile and desktop layouts are tested.
18. Backup, monitoring, and recovery procedures are documented.

Required final implementation report

At the end of the implementation, provide a clear report with these categories:

* Implemented and tested.
* Implemented but not fully tested.
* Awaiting API credentials or external configuration.
* Not implemented.
* Blocked by Base44 or another technical limitation.

Also report:

* Which Runway models and endpoints were verified and integrated.
* Which external services are connected.
* Which credentials or configuration steps are still required.
* Current generation-cost tracking capabilities.
* Known limitations.
* Security and performance test results.
* Recommended next steps.

Do not use placeholder data to claim real integration.

Do not mark a feature complete simply because its interface has been created.

▶ v2 ADDITION — Report format

Present the final report (and each phase report) as a table with columns: Feature | Status (one of the five labels) | Evidence (how it was tested) | Notes / what is needed next. Follow the table with the other report items listed above, and finish with the three most important next steps.

▶ v2 ADDITION — First response

Before writing code, reply with: (1) what you found already built in this app, (2) the Base44 limitations that affect this specification, (3) the Runway model, endpoint, and costs you verified, (4) the secrets you need from me, and (5) your plan for Phase 0 and Phase 1. Then begin Phase 0.

⸻

FINAL INSTRUCTION: Build VIRALAI as a real, secure, mobile-first AI entertainment and social platform. Prioritize a working photo-to-video experience powered initially by Runway Dev, preserve the ability to integrate other AI providers, and create a strong foundation for sustainable growth and profitability.

⸻
APPENDIX — v2 CHANGE LOG

Nothing from the original specification was removed. Added in v2:

* Section 0: how to use the prompt, priority order, phase-by-phase reporting, and exact status labels.
* Experience targets (time to first video, sign-up at generation time, progress while waiting).
* Brand deliverables and design tokens; mobile navigation clarifications.
* Runway API reference notes (base URL, version header, endpoints, task statuses, models, cost tracking) — to be re-verified.
* Generation pipeline rules: polling, output copy to own storage, input validation, idempotency, reserve/commit/release credit flow, concurrency limits.
* Minimum provider interface contract and shared error codes.
* Template data structure and launch-set guidance.
* Video editing feasibility on Base44.
* Feed details, empty-feed plan, and AI labelling.
* Messaging safety defaults and referral abuse controls.
* Credit economics, ledger fields, and app-store payment note.
* Face-photo safety rules, takedown process, minimum age, and a legal/regulatory checklist for Canada and the US.
* Key fields for core database entities.
* Base44-specific architecture notes and migration plan.
* North-star metric.
* Must-pass test cases for money and credits.
* Phase 0, Phase 1 Definition of Done, and build order.
* Report table format and required first response.



▶ v2 ADDITION — Launch style collections (signature VIRALAI styles)

Build the launch template set around these four collections. Test each style on many different selfies and launch only the ones that reliably look good.

1. Caribbean Vibes (VIRALAI's signature collection)
   * Carnival Dancer: the person dancing in a colourful carnival costume and parade.
   * Dancehall Music Video: the person in a vibrant dancehall-style music video scene.
   * Island Paradise: the person on a Caribbean beach at sunset.

2. Funny Transformations
   * Baby Me: the person as a baby.
   * Future Me: the person as an elderly version of themselves.
   * Cartoon Me: the person as an animated cartoon character (original style, not copying any studio's characters).

3. Main Character Moments
   * Red Carpet: the person arriving at a premiere with flashing cameras.
   * Movie Trailer: the person as the hero of a dramatic action-movie trailer.
   * Magazine Cover: the person on a magazine cover that comes to life (invented magazine names only).

4. Duo Styles (built for sharing)
   * Hug Me: two uploaded photos become a short hugging video.
   * Dance Battle: two people dancing together or against each other.
   * Both people must confirm consent; if the second person is not a VIRALAI user, the uploader must confirm they have that person's permission.

Rules for all styles:
* No real celebrities, brands, logos, or copyrighted characters.
* Duo and transformation styles must pass the face-photo safety rules in Section 19.
* Admins can feature a collection, add seasonal styles (e.g. Carnival season, holidays), and retire styles with low success rates.
▶ v2 ADDITION — Weekly style challenge (add to Section 12)

* Run one "Challenge of the Week" tied to a featured launch style (e.g. Carnival Dance-Off, Best Baby Me, Red Carpet Week).
* Each challenge has a start date, closing date, clear rules, and a featured hashtag.
* Tapping the challenge opens Create with that style pre-selected.
* Entries appear in a dedicated challenge feed; winners are chosen by transparent rules (real user reactions, judges, or both — stated up front).
* Prizes can be bonus credits, a featured spot on the homepage, or a profile badge.
* Admins can schedule challenges weeks in advance and reuse past challenge formats.

▶ v2 ADDITION — Pre-launch waitlist and early-access credits (add to Section 25)

* Before public launch, the homepage shows a waitlist sign-up with email and consent to receive launch updates (CASL-compliant).
* Waitlist members get a referral link; moving up the list or earning bonus credits for each friend who joins and verifies their email.
* At launch, early members receive a limited number of free welcome credits (amount set by admins) with an expiry date.
* Track waitlist sign-ups, referral sources, and how many waitlist members complete a first generation after launch.
* Cap early-access credits overall so total free-generation spend stays within the admin-set budget.
