/**
 * API constants and helper functions for YouTube Lounge
 */

export const API_BASE = "https://www.youtube.com/api/lounge";

/**
 * Returns thumbnail URL for given video.
 * Use thumbnail idx to get different thumbnails.
 */
export function getThumbnailUrl(videoId: string, thumbnailIdx: number = 0): string {
  return `https://img.youtube.com/vi/${videoId}/${thumbnailIdx}.jpg`;
}

/**
 * Uses the traditional YouTube API to enumerate available subtitle tracks.
 */
export async function getAvailableCaptions(
  apiKey: string,
  videoId: string
): Promise<string[]> {
  const ytBaseUrl = "https://www.googleapis.com/youtube/v3/captions";
  const params = new URLSearchParams({
    part: "snippet",
    videoId: videoId,
    key: apiKey,
  });

  const response = await fetch(`${ytBaseUrl}?${params}`);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    items?: Array<{ snippet?: { language?: string } }>;
  };
  const languages: string[] = [];

  for (const item of data.items || []) {
    const snippet = item.snippet || {};
    const language = snippet.language;
    if (language && !languages.includes(language)) {
      languages.push(language);
    }
  }

  return languages;
}
