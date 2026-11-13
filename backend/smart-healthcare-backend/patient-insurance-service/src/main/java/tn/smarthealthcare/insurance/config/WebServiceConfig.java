package tn.smarthealthcare.insurance.config;

import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.ws.config.annotation.EnableWs;
import org.springframework.ws.transport.http.MessageDispatcherServlet;
import org.springframework.ws.wsdl.wsdl11.DefaultWsdl11Definition;
import org.springframework.xml.xsd.SimpleXsdSchema;
import org.springframework.xml.xsd.XsdSchema;

/**
 * Configuration Spring-WS : expose le endpoint SOAP sur /ws et le WSDL genere
 * automatiquement a partir du XSD sur /ws/patient-insurance.wsdl
 */
@EnableWs
@Configuration
public class WebServiceConfig {

    public static final String NAMESPACE = "http://smarthealthcare.tn/insurance";

    @Bean
    public ServletRegistrationBean<MessageDispatcherServlet> messageDispatcherServlet(ApplicationContext context) {
        MessageDispatcherServlet servlet = new MessageDispatcherServlet();
        servlet.setApplicationContext(context);
        servlet.setTransformWsdlLocations(true);
        return new ServletRegistrationBean<>(servlet, "/ws/*");
    }

    /** Le nom du bean determine l'URL du WSDL : /ws/patient-insurance.wsdl */
    @Bean(name = "patient-insurance")
    public DefaultWsdl11Definition defaultWsdl11Definition(XsdSchema insuranceSchema) {
        DefaultWsdl11Definition wsdl = new DefaultWsdl11Definition();
        wsdl.setPortTypeName("PatientInsurancePort");
        wsdl.setLocationUri("/ws");
        wsdl.setTargetNamespace(NAMESPACE);
        wsdl.setSchema(insuranceSchema);
        return wsdl;
    }

    @Bean
    public XsdSchema insuranceSchema() {
        return new SimpleXsdSchema(new ClassPathResource("xsd/patient-insurance.xsd"));
    }
}
