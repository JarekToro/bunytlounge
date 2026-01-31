/**
 * Possible exceptions thrown by this library
 */

/**
 * This exception indicates an operation that failed due to an incorrect state.
 * The operation requires that there is an active connection to the API.
 * Use the connected() and connect() functions on YtLoungeApi.
 */
export class NotConnectedException extends Error {
  constructor(message: string = "Not connected") {
    super(message);
    this.name = "NotConnectedException";
  }
}

/**
 * This exception indicates an operation that failed due to an incorrect state.
 * The operation requires that the API has been paired with a screen.
 * Use the paired() and pair() functions on YtLoungeApi.
 */
export class NotPairedException extends Error {
  constructor(message: string = "Not paired") {
    super(message);
    this.name = "NotPairedException";
  }
}

/**
 * This exception indicates an operation that failed due to an incorrect state.
 * The operation requires that the API has been linked with a screen.
 * Use the linked(), pair() and refresh_auth() functions on YtLoungeApi.
 */
export class NotLinkedException extends Error {
  constructor(message: string = "Not linked") {
    super(message);
    this.name = "NotLinkedException";
  }
}

/**
 * This exception indicates an operation that failed due to connecting to an
 * unsupported client. Some YouTube clients (currently YouTube TV for Kids) are
 * not supported by this library and will raise this exception when attempting
 * to connect to them.
 */
export class NotSupportedException extends Error {
  constructor(message: string = "Not supported") {
    super(message);
    this.name = "NotSupportedException";
  }
}
