const REAL_STUDIO_POOL = [
  { file: 'wedding/bride-story.webp', title: 'Bridal Portrait Story', ceremony: 'Shaadi', tags: ['bride', 'priya', 'family', 'wedding'] },
  { file: 'wedding/bride-story-2.webp', title: 'Bridal Pheras Moment', ceremony: 'Shaadi', tags: ['bride', 'wedding', 'pheras'] },
  { file: 'wedding/bride-story-3.webp', title: 'Royal Bridal Frame', ceremony: 'Shaadi', tags: ['bride', 'wedding', 'portrait'] },
  { file: 'wedding/wedding-photography.webp', title: 'Wedding Photography Frame', ceremony: 'Shaadi', tags: ['groom', 'bride', 'pheras', 'family'] },
  { file: 'wedding/candid-photography.webp', title: 'Candid Celebration Moments', ceremony: 'Tilak & Reception', tags: ['couple', 'friends', 'reception', 'candid'] },
  { file: 'wedding/traditional-photography.webp', title: 'Traditional Family Rituals', ceremony: 'Shaadi', tags: ['family', 'traditional', 'wedding'] },
  { file: 'wedding/cinematic-film.webp', title: 'Cinematic Couple Frame', ceremony: 'Shaadi', tags: ['couple', 'cinematic', 'wedding'] },
  { file: 'wedding/drone-videography.webp', title: 'Grand Baraat Aerial', ceremony: 'Shaadi', tags: ['baraat', 'groom', 'family', 'friends'] },
  { file: 'haldi/haldi-amp-mehendi.webp', title: 'Haldi & Mehndi Joy', ceremony: 'Haldi & Mehndi', tags: ['haldi', 'mehndi', 'friends', 'bride'] },
  { file: 'pre-wedding/pre-wedding-shoot.webp', title: 'Pre-Wedding Outdoor Story', ceremony: 'Pre-Wedding', tags: ['couple', 'pre-wedding', 'family'] },
  { file: 'album/wedding-album.webp', title: 'Hand-Bound Wedding Album', ceremony: 'Shaadi', tags: ['couple', 'family', 'album'] },
  { file: 'wedding/ankite-1.webp', title: 'Ankit Wedding Portrait', ceremony: 'Shaadi', tags: ['groom', 'ankit', 'family'] },
  { file: 'wedding/ankite-2.webp', title: 'Ankit Couple Frame', ceremony: 'Shaadi', tags: ['couple', 'ankit', 'wedding'] },
  { file: 'wedding/ankite-3.webp', title: 'Ankit Celebration Highlight', ceremony: 'Reception', tags: ['couple', 'friends', 'reception'] },
  { file: 'wedding/sandeep-1.webp', title: 'Sandeep & Family Portrait', ceremony: 'Wedding', tags: ['family', 'friends', 'sandeep', 'groom'] },
  { file: 'wedding/post-1.webp', title: 'Mandap Golden Hour', ceremony: 'Shaadi', tags: ['bride', 'groom', 'couple'] },
  { file: 'wedding/post-2.webp', title: 'Family Blessing Moment', ceremony: 'Shaadi', tags: ['family', 'friends', 'bride'] },
  { file: 'wedding/post-3.webp', title: 'Reception Couple Portrait', ceremony: 'Reception', tags: ['couple', 'reception', 'friends'] },
  { file: 'wedding/post-4.webp', title: 'Tilak Ceremony Frame', ceremony: 'Tilak', tags: ['tilak', 'groom', 'family'] },
  { file: 'wedding/post-5.webp', title: 'Bride Entry Emotion', ceremony: 'Shaadi', tags: ['bride', 'family', 'wedding'] },
  { file: 'wedding/post-6.webp', title: 'Couple Varmala Highlight', ceremony: 'Shaadi', tags: ['couple', 'bride', 'groom'] },
  { file: 'wedding/post-7.webp', title: 'Evening Sangeet Celebration', ceremony: 'Sangeet', tags: ['friends', 'family', 'couple'] },
  { file: 'wedding/glow.webp', title: 'Golden Light Portrait', ceremony: 'Shaadi', tags: ['bride', 'portrait', 'wedding'] },
  { file: 'wedding/dsc00601.webp', title: 'Ceremony Candid Frame', ceremony: 'Shaadi', tags: ['family', 'friends', 'wedding'] },
];

export const SAMPLE_ALBUM_PHOTOS = REAL_STUDIO_POOL.map((item, idx) => {
  const [cat, fileName] = item.file.split('/');
  return {
    id: `album-${idx + 1}`,
    externalImageId: `album-${idx + 1}`,
    albumCode: 'sample-wedding',
    title: item.title,
    ceremony: item.ceremony,
    hdUrl: `/assets/photos/${cat}/${fileName}`,
    thumbUrl: `/assets/photos/${cat}/thumbs/${fileName}`,
    guestTags: item.tags,
  };
});
