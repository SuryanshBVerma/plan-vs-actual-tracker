import { PasswordHasher, TokenService, UserRepository } from '../ports';

export class InvalidCredentialsError extends Error {
  readonly code = 'UNAUTHORIZED';

  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

export class LoginUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user || !(await this.passwordHasher.compare(password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    return { token: this.tokenService.sign(user.id), user: { id: user.id, email: user.email } };
  }
}
