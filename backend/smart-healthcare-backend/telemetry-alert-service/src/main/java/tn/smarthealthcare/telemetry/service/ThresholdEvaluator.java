package tn.smarthealthcare.telemetry.service;

import org.springframework.stereotype.Component;
import tn.smarthealthcare.telemetry.grpc.EmergencyAlert;
import tn.smarthealthcare.telemetry.grpc.Severity;
import tn.smarthealthcare.telemetry.grpc.VitalSigns;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Detection immediate des depassements de seuils critiques.
 * (Seuils pedagogiques, a ne pas utiliser en conditions cliniques reelles.)
 *
 * <pre>
 *  FC     : &gt;150 ou &lt;40 bpm -> CRITICAL (crise cardiaque) ; 120-150 ou 40-49 -> HIGH
 *  SpO2   : &lt;85 % -> CRITICAL (detresse respiratoire) ; 85-89 % -> HIGH
 *  Temp.  : &gt;=39.5 ou &lt;35 -> HIGH
 *  Tension: systolique &gt;=180 ou &lt;80 -> HIGH
 *  Chute  : detectee -> HIGH
 * </pre>
 */
@Component
public class ThresholdEvaluator {

    public record Thresholds(int hrHigh, int hrCritical, int spo2High, int spo2Critical, double tempHigh, int sysHigh) {}

    private volatile Thresholds current = new Thresholds(120, 150, 90, 85, 39.5, 180);

    public Thresholds getThresholds() {
        return current;
    }

    public Thresholds updateThresholds(Thresholds next) {
        if (next != null) {
            this.current = next;
        }
        return this.current;
    }

    public List<EmergencyAlert> evaluate(VitalSigns v) {
        List<EmergencyAlert> out = new ArrayList<>();
        Thresholds tCfg = this.current;

        int hr = v.getHeartRate();
        if (hr > 0) {
            if (hr > tCfg.hrCritical() || hr < 40)
                out.add(alert(v, "CRISE_CARDIAQUE", Severity.SEVERITY_CRITICAL, "Frequence cardiaque critique : " + hr + " bpm", hr, "bpm"));
            else if (hr >= tCfg.hrHigh())
                out.add(alert(v, "TACHYCARDIE", Severity.SEVERITY_HIGH, "Tachycardie : " + hr + " bpm", hr, "bpm"));
            else if (hr < 50)
                out.add(alert(v, "BRADYCARDIE", Severity.SEVERITY_HIGH, "Bradycardie : " + hr + " bpm", hr, "bpm"));
        }

        int spo2 = v.getSpo2();
        if (spo2 > 0) {
            if (spo2 < tCfg.spo2Critical())
                out.add(alert(v, "DETRESSE_RESPIRATOIRE", Severity.SEVERITY_CRITICAL, "Saturation en oxygene critique : " + spo2 + " %", spo2, "%"));
            else if (spo2 < tCfg.spo2High())
                out.add(alert(v, "HYPOXEMIE", Severity.SEVERITY_HIGH, "Hypoxemie : SpO2 a " + spo2 + " %", spo2, "%"));
        }

        double t = v.getTemperature();
        if (t > 0) {
            if (t >= tCfg.tempHigh())
                out.add(alert(v, "FIEVRE_ELEVEE", Severity.SEVERITY_HIGH, "Fievre elevee : " + t + " °C", t, "°C"));
            else if (t < 35.0)
                out.add(alert(v, "HYPOTHERMIE", Severity.SEVERITY_HIGH, "Hypothermie : " + t + " °C", t, "°C"));
        }

        int sys = v.getSystolic();
        if (sys > 0) {
            if (sys >= tCfg.sysHigh())
                out.add(alert(v, "CRISE_HYPERTENSIVE", Severity.SEVERITY_HIGH, "Tension systolique elevee : " + sys + " mmHg", sys, "mmHg"));
            else if (sys < 80)
                out.add(alert(v, "HYPOTENSION_SEVERE", Severity.SEVERITY_HIGH, "Hypotension severe : " + sys + " mmHg", sys, "mmHg"));
        }

        if (v.getFallDetected())
            out.add(alert(v, "CHUTE", Severity.SEVERITY_HIGH, "Chute detectee par le capteur", 1, ""));

        return out;
    }

    private EmergencyAlert alert(VitalSigns v, String type, Severity sev, String msg, double value, String unit) {
        return EmergencyAlert.newBuilder()
                .setAlertId(UUID.randomUUID().toString())
                .setPatientId(v.getPatientId())
                .setType(type)
                .setSeverity(sev)
                .setMessage(msg)
                .setMeasuredValue(value)
                .setUnit(unit)
                .setTimestampMs(v.getTimestampMs() > 0 ? v.getTimestampMs() : System.currentTimeMillis())
                .setSnapshot(v)
                .build();
    }
}
