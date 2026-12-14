/**
 * The work lights' circuit. The safety switch on the switchboard trips it
 * and resets it (see Switchboard.svelte); the lights go out and strike again
 * to match (see PendantLight.svelte). `breaker` is the safety switch itself:
 * with no mouse to hold the torch, it shines on that, so it can be found
 * again in the dark.
 */
export const mains = $state<{ live: boolean; breaker?: HTMLElement }>({ live: true });
