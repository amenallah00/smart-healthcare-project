package tn.smarthealthcare.orchestrator.config;

import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/** Fabrique de RestClient avec timeouts courts (une alerte medicale ne doit pas attendre). */
public final class HttpClients {
    private HttpClients() {}

    public static RestClient create(String baseUrl, int timeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeoutMs);
        factory.setReadTimeout(timeoutMs);
        return RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }
}
