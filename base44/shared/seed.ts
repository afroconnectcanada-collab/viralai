// Launch style collections from the VIRALAI spec. Seeded with status "testing": only admins see
// them until each one has been tried on many different selfies and switched to "live".
//
// Prompt rules: no real celebrities, brands, logos, studio characters or real magazine names.
// Runway animates the uploaded photo as the first frame, so prompts describe motion and scene
// around the same person rather than replacing them.

export const LAUNCH_TEMPLATES = [
  // 1. Caribbean Vibes — signature collection
  {
    slug: "carnival-dancer", name: "Carnival Dancer", collection: "caribbean_vibes", emoji: "🪅", sort_order: 10, featured: true,
    description: "Dance through a colourful Caribbean carnival parade.",
    prompt_text: "The same person from the photo joyfully dancing in a vibrant Caribbean carnival parade, wearing a colourful feathered and sequined carnival costume, confetti and bright flags, steel drum band energy, warm sunlight, handheld camera following the dancer, celebratory mood.",
  },
  {
    slug: "dancehall-video", name: "Dancehall Music Video", collection: "caribbean_vibes", emoji: "🔊", sort_order: 11, featured: true,
    description: "Star in your own vibrant dancehall music video scene.",
    prompt_text: "The same person from the photo dancing confidently in a vibrant dancehall music video scene, colourful street party at night with neon lights and big speaker stacks, smooth camera push-in, energetic rhythmic movement, music video lighting.",
  },
  {
    slug: "island-paradise", name: "Island Paradise", collection: "caribbean_vibes", emoji: "🌴", sort_order: 12,
    description: "Relax on a Caribbean beach at golden-hour sunset.",
    prompt_text: "The same person from the photo smiling on a beautiful Caribbean beach at golden-hour sunset, turquoise water, palm trees swaying in a gentle breeze, hair moving in the wind, slow cinematic orbit camera, warm relaxed mood.",
  },
  // 2. Funny Transformations
  {
    slug: "baby-me", name: "Baby Me", collection: "funny_transformations", emoji: "👶", sort_order: 20, featured: true,
    description: "See yourself as an adorable baby.",
    prompt_text: "The person gradually and smoothly transforms into an adorable baby version of themselves with the same facial features and expression, sitting and giggling, soft bright nursery lighting, playful and wholesome, gentle camera movement.",
  },
  {
    slug: "future-me", name: "Future Me", collection: "funny_transformations", emoji: "👵", sort_order: 21,
    description: "Fast-forward to a wise, elderly version of you.",
    prompt_text: "The person gradually and smoothly ages into a graceful elderly version of themselves, grey hair and gentle wrinkles appearing, keeping the same facial features, they smile warmly at the camera, soft natural light, respectful and charming.",
  },
  {
    slug: "cartoon-me", name: "Cartoon Me", collection: "funny_transformations", emoji: "🎨", sort_order: 22,
    description: "Become an original animated cartoon character.",
    prompt_text: "The person transforms into an original stylised 3D animated cartoon character with the same hairstyle, outfit colours and expression, big expressive eyes, waving happily at the camera, bright original art style not resembling any existing studio or character.",
  },
  // 3. Main Character Moments
  {
    slug: "red-carpet", name: "Red Carpet", collection: "main_character", emoji: "📸", sort_order: 30, featured: true,
    description: "Arrive at the premiere with cameras flashing.",
    prompt_text: "The same person from the photo arriving at a glamorous movie premiere on a red carpet at night, elegant outfit, photographers' camera flashes popping, velvet ropes, they pose confidently and smile, slow-motion tracking shot, no logos or brand names.",
  },
  {
    slug: "movie-trailer", name: "Movie Trailer", collection: "main_character", emoji: "🎬", sort_order: 31,
    description: "You're the hero of a dramatic action trailer.",
    prompt_text: "The same person from the photo as the hero of a dramatic action movie trailer, walking toward the camera in slow motion, cinematic teal and orange lighting, wind and dust, sparks in the background, epic tension, anamorphic film look, no weapons.",
  },
  {
    slug: "magazine-cover", name: "Magazine Cover", collection: "main_character", emoji: "✨", sort_order: 32,
    description: "Your magazine cover comes to life.",
    prompt_text: "The same person from the photo posing as the cover star of a glossy fashion magazine that comes to life, studio lighting, subtle confident pose changes, camera slowly pushing in, invented magazine title VIRAL on the cover, no real magazine names or logos.",
  },
  // 4. Duo Styles — two photos are combined side by side in the browser first (behind the duo_styles flag)
  {
    slug: "hug-me", name: "Hug Me", collection: "duo", emoji: "🤗", sort_order: 40, input_count: 2, ratio: "1280:720",
    description: "Two photos become a warm, wholesome hug.",
    prompt_text: "The two people from the image turn toward each other, smile, and share a warm friendly hug, wholesome and joyful, soft natural light, gentle camera movement, keep both people's faces and outfits consistent.",
  },
  {
    slug: "dance-battle", name: "Dance Battle", collection: "duo", emoji: "🕺", sort_order: 41, input_count: 2, ratio: "1280:720",
    description: "Two friends face off in a fun dance battle.",
    prompt_text: "The two people from the image have a fun, friendly dance battle facing each other on a colourful stage with party lights, taking turns with energetic moves and laughing, crowd energy, dynamic camera, keep both people's faces consistent.",
  },
];

export const DEFAULT_MODELS = [
  {
    provider_key: "runway", model_id: "gen4_turbo", label: "Runway Gen-4 Turbo (image to video)", generation_type: "image_to_video",
    provider_credits_per_second: 5, usd_per_provider_credit: 0.01,
    allowed_ratios: ["720:1280", "1280:720", "960:960", "832:1104", "1104:832", "1584:672"], allowed_durations: [5, 10],
    notes: "Default: cheapest Runway image-to-video model. Re-verify ratios, durations and rate in Runway's docs.",
  },
  {
    provider_key: "runway", model_id: "gen4.5", label: "Runway Gen-4.5 (higher quality)", generation_type: "image_to_video",
    provider_credits_per_second: 12, usd_per_provider_credit: 0.01, enabled: false,
    allowed_ratios: ["720:1280", "1280:720", "960:960", "832:1104", "1104:832", "1584:672"], allowed_durations: [5, 10],
    notes: "Disabled by default. About 2.4x the cost of gen4_turbo.",
  },
];
