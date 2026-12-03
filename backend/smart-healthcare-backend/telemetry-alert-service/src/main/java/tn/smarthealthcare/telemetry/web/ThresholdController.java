package tn.smarthealthcare.telemetry.web;

import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.telemetry.service.ThresholdEvaluator;
import tn.smarthealthcare.telemetry.service.ThresholdEvaluator.Thresholds;

@RestController
@RequestMapping("/api/thresholds")
public class ThresholdController {

    private final ThresholdEvaluator evaluator;

    public ThresholdController(ThresholdEvaluator evaluator) {
        this.evaluator = evaluator;
    }

    @GetMapping
    public Thresholds get() {
        return evaluator.getThresholds();
    }

    @PutMapping
    public Thresholds update(@RequestBody Thresholds next) {
        return evaluator.updateThresholds(next);
    }
}
