import type { ButtonProps } from '../src/button'

type Assignable<From, To> = From extends To ? true : false

/** An icon-only button with no accessible name must not satisfy ButtonProps. */
export const iconOnlyRequiresName: Assignable<{ iconOnly: true }, ButtonProps> = false

/** Naming the icon-only button with `aria-label` satisfies the discriminant. */
export const namedIconOnly: Assignable<{ iconOnly: true; 'aria-label': string }, ButtonProps> = true

/** Ordinary buttons keep every native attribute optional. */
export const plainButton: Assignable<{ intent: 'primary' }, ButtonProps> = true
