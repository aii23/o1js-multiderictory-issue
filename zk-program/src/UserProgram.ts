import { Field, ZkProgram, UInt64, Bool } from 'o1js';
import { UserData } from 'struct-lib';

/**
 * ZkProgram that uses UserData struct for state management
 */
export const UserProgram = ZkProgram({
  name: 'UserProgram',
  publicInput: UserData,
  publicOutput: UserData,

  methods: {
    /**
     * Initialize a new user with given ID
     */
    initUser: {
      privateInputs: [Field],
      async method(currentState: UserData, userId: Field) {
        // Verify the current state is empty
        currentState.id.assertEquals(Field(0));

        // Create new user state
        const newState = UserData.create(
          userId,
          UInt64.from(0),
          Bool(true),
          Field(0),
          UInt64.from(0)
        );

        return {
          publicOutput: newState,
        };
      },
    },

    /**
     * Update user balance
     */
    updateBalance: {
      privateInputs: [UInt64],
      async method(currentState: UserData, newBalance: UInt64) {
        // Verify user is active
        currentState.isActive.assertTrue();

        // Create updated state with new balance and incremented nonce
        const updatedState = currentState
          .updateBalance(newBalance)
          .incrementNonce();

        return {
          publicOutput: updatedState,
        };
      },
    },

    /**
     * Deactivate user
     */
    deactivateUser: {
      privateInputs: [],
      async method(currentState: UserData) {
        // Verify user is currently active
        currentState.isActive.assertTrue();

        // Create deactivated state
        const deactivatedState = new UserData({
          ...currentState,
          isActive: Bool(false),
          nonce: currentState.nonce.add(1),
        });

        return {
          publicOutput: deactivatedState,
        };
      },
    },
  },
});

export class UserProgramProof extends ZkProgram.Proof(UserProgram) {}
