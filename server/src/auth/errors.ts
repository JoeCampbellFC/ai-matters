/** No authenticated app session (as opposed to AuthRequiredError, which is about the iManage MCP connection). */
export class AppAuthRequiredError extends Error {
  constructor(message = 'Sign in required.') {
    super(message)
    this.name = 'AppAuthRequiredError'
  }
}

/** A login attempt with a username/password combination that doesn't match any app_users row. */
export class InvalidCredentialsError extends Error {
  constructor(message = 'Incorrect username or password.') {
    super(message)
    this.name = 'InvalidCredentialsError'
  }
}
