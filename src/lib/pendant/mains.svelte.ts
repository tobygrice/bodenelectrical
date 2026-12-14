/**
 * The work lights' circuit. The safety switch on the switchboard trips it
 * and resets it (see Switchboard.svelte); the lights go out and strike again
 * to match (see PendantLight.svelte).
 */
export const mains = $state<{ live: boolean }>({ live: true });
