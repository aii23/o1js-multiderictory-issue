import { Field, UInt64, Bool } from 'o1js';
import { UserData } from 'struct-lib';
import { UserProgram } from './UserProgram.js';

describe('UserProgram', () => {
  let compiled = false;

  beforeAll(async () => {
    // Compile the zkProgram
    console.log('Compiling UserProgram...');
    const startTime = Date.now();

    await UserProgram.compile();

    const compilationTime = Date.now() - startTime;
    console.log(`Compilation completed in ${compilationTime}ms`);
    compiled = true;
  });

  it('should compile successfully', () => {
    expect(compiled).toBe(true);
  });

  it('should initialize a user', async () => {
    const emptyState = UserData.empty();
    const userId = Field(42);

    const proof = await UserProgram.initUser(emptyState, userId);

    expect(proof.proof.publicOutput.id.toString()).toBe('42');
    expect(proof.proof.publicOutput.isActive.toBoolean()).toBe(true);
    expect(proof.proof.publicOutput.balance.toString()).toBe('0');
  });

  it('should update user balance', async () => {
    // First create an initial user state
    const initialState = UserData.create(
      Field(1),
      UInt64.from(100),
      Bool(true),
      Field(0),
      UInt64.from(0)
    );

    const newBalance = UInt64.from(500);
    const proof = await UserProgram.updateBalance(initialState, newBalance);

    expect(proof.proof.publicOutput.balance.toString()).toBe('500');
    expect(proof.proof.publicOutput.nonce.toString()).toBe('1');
  });

  it('should deactivate user', async () => {
    const activeUser = UserData.create(
      Field(1),
      UInt64.from(100),
      Bool(true),
      Field(0),
      UInt64.from(0)
    );

    const proof = await UserProgram.deactivateUser(activeUser);

    expect(proof.proof.publicOutput.isActive.toBoolean()).toBe(false);
    expect(proof.proof.publicOutput.nonce.toString()).toBe('1');
  });
});
