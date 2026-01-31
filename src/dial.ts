/**
 * Helper functions for discovering YouTube Lounge through DIAL
 */

/**
 * YouTube screen obtained using DIAL
 */
export interface DialResult {
  screenName: string;
  screenId: string;
}

const DEVICE_NAMESPACE = "urn:schemas-upnp-org:device-1-0";
const SERVICE_NAMESPACE = "urn:dial-multiscreen-org:schemas:dial";

/**
 * Simple XML parser helper to find element text with namespace handling
 */
function findElementText(
  xmlText: string,
  elementPath: string,
  defaultValue: string = ""
): string {
  // Simple regex-based XML parsing for the specific elements we need
  // This avoids needing a full XML parser dependency
  const elementName = elementPath.split("/").pop() || elementPath;
  const regex = new RegExp(`<${elementName}[^>]*>([^<]*)</${elementName}>`, "i");
  const match = xmlText.match(regex);
  return match ? match[1] : defaultValue;
}

/**
 * Tries to get YouTube screen id from a DIAL endpoint
 */
export async function getScreenIdFromDial(url: string): Promise<DialResult | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return null;
    }

    const headers = response.headers;
    const xmlText = await response.text();

    const friendlyName = findElementText(xmlText, "friendlyName", "");
    const appUrl = headers.get("application-url");
    if (!appUrl) {
      return null;
    }

    const youtubeUrl = appUrl + "YouTube";
    const youtubeResponse = await fetch(youtubeUrl);
    if (!youtubeResponse.ok) {
      return null;
    }

    const serviceXml = await youtubeResponse.text();
    const screenId = findElementText(serviceXml, "screenId");

    if (screenId) {
      return {
        screenName: friendlyName,
        screenId: screenId,
      };
    }

    return null;
  } catch {
    return null;
  }
}
