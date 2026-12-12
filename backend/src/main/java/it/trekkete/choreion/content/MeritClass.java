package it.trekkete.choreion.content;

import java.math.BigDecimal;

/**
 * Merit classes of a piece by duration (Regolamento Tecnico FISB Rev. 34/2026, tables 26 and 30;
 * class AA has been abolished). Pieces shorter than 6 s are not valid and have no class.
 */
public enum MeritClass {
    E, D, C, B, A;

    public static MeritClass fromDuration(BigDecimal seconds) {
        if (seconds == null || seconds.compareTo(new BigDecimal("6.00")) < 0) {
            return null;
        }
        if (seconds.compareTo(new BigDecimal("9.00")) < 0) {
            return E;
        }
        if (seconds.compareTo(new BigDecimal("12.00")) < 0) {
            return D;
        }
        if (seconds.compareTo(new BigDecimal("15.50")) < 0) {
            return C;
        }
        if (seconds.compareTo(new BigDecimal("21.50")) < 0) {
            return B;
        }
        return A;
    }
}
