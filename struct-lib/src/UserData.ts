import { Field, Struct, PublicKey, UInt64, Bool } from 'o1js';

/**
 * UserData struct containing several fields of different types
 */
export class UserData extends Struct({
  id: Field,
  balance: UInt64,
  isActive: Bool,
  nonce: Field,
  lastActionTimestamp: UInt64,
}) {
  static empty(): UserData {
    return new UserData({
      id: Field(0),
      balance: UInt64.from(0),
      isActive: Bool(false),
      nonce: Field(0),
      lastActionTimestamp: UInt64.from(0),
    });
  }

  static create(
    id: Field,
    balance: UInt64,
    isActive: Bool,
    nonce: Field,
    lastActionTimestamp: UInt64
  ): UserData {
    return new UserData({
      id,
      balance,
      isActive,
      nonce,
      lastActionTimestamp,
    });
  }

  incrementNonce(): UserData {
    return new UserData({
      ...this,
      nonce: this.nonce.add(1),
    });
  }

  updateBalance(newBalance: UInt64): UserData {
    return new UserData({
      ...this,
      balance: newBalance,
    });
  }
}

