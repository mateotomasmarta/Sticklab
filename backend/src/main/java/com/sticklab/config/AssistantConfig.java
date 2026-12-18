package com.sticklab.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registra la configuración del asistente de IA. */
@Configuration
@EnableConfigurationProperties(AssistantProperties.class)
public class AssistantConfig {
}
