package it.trekkete.choreion.content;

/**
 * Marching pace. Choreography lengths are counted in SLOW steps; slow step k falls on fast step
 * 2k - 1 (decisions D35, D40), so N slow steps last 2N - 1 fast steps.
 */
public enum Pace {
    FAST, SLOW;

    /** Number of steps an athlete at this pace takes in a choreography of {@code slowSteps}. */
    public int stepsFor(int slowSteps) {
        return this == SLOW ? slowSteps : 2 * slowSteps - 1;
    }

    /** Number of positions of a movement: the start position plus one per step. */
    public int positionsFor(int slowSteps) {
        return stepsFor(slowSteps) + 1;
    }
}
