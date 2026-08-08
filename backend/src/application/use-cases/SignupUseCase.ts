import { PasswordHasher, TokenService, UserRepository } from '../ports';

export class DuplicateEmailError extends Error {
  readonly code = 'DUPLICATE';

  constructor() {
    super('An account with that email already exists');
    this.name = 'DuplicateEmailError';
  }
}

export class SignupUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(email: string, password: string) {
    if (await this.users.findByEmail(email)) {
      throw new DuplicateEmailError();
    }

    const user = await this.users.create(email, await this.passwordHasher.hash(password));
    return { token: this.tokenService.sign(user.id), user: { id: user.id, email: user.email } };
  }
}
