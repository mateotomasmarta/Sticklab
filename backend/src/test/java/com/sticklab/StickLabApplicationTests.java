package com.sticklab;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/** Arranca la app entera: las migraciones corren y Hibernate valida que las tablas coincidan con las entidades. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class StickLabApplicationTests {

    @Test
    void contextLoads() {
    }
}
