/**
 * Utility functions for YouTube Lounge API
 */

/**
 * Reader interface that works with both standard and Bun readers
 */
interface StreamReader {
  read(): Promise<{ done: boolean; value?: Uint8Array }>;
}

/**
 * Async generator that yields lines from a ReadableStream
 */
export async function* iterResponseLines(
  reader: StreamReader
): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      if (buffer) {
        yield buffer;
      }
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      yield line;
    }
  }
}

/**
 * Async generator that converts a sync iterable to async
 */
export async function* asAsyncIterable<T>(iterable: Iterable<T>): AsyncGenerator<T> {
  for (const item of iterable) {
    yield item;
  }
}
