import { PrismaClient, Role, UserStatus } from "@prisma/client";
import bcrypt from "bcrypt";
import { elasticClient, PRODUCTS_INDEX } from "../src/config/elastic.js";
import { initProductsIndex, bulkIndexProducts } from "../src/services/search.js";

const prisma = new PrismaClient();

const categoriesData = [
  {
    "name": "Microcontroladores & Placas",
    "slug": "microcontroladores",
    "description": "Placas de desenvolvimento, SoCs e microcontroladores para IoT e automação."
  },
  {
    "name": "Sensores",
    "slug": "sensores",
    "description": "Transdutores de temperatura, umidade, movimento, distância e ambientais."
  },
  {
    "name": "Displays & Atuadores",
    "slug": "displays-atuadores",
    "description": "Telas OLED, LCD, servomotores, drivers de passo e relés de potência."
  },
  {
    "name": "Prototipagem & Conexões",
    "slug": "prototipagem-conexoes",
    "description": "Protoboards, jumpers macho-fêmea, cabos de bancada e bornes."
  },
  {
    "name": "Fontes & Reguladores",
    "slug": "fontes-reguladores",
    "description": "Módulos de alimentação linear e chaveada step-down/step-up de precisão."
  },
  {
    "name": "Comunicação & Redes",
    "slug": "comunicacao-redes",
    "description": "Módulos sem fio Wi-Fi, Bluetooth, LoRa, RF 433MHz, GPS e barramentos industriais."
  }
];

const productsData = [
  {
    "name": "Módulo ESP32 DevKit V1 Wi-Fi + Bluetooth BLE",
    "slug": "modulo-esp32-devkit-v1",
    "description": "Microcontrolador de 32 bits dual-core com clock de até 240MHz, antena integrada, 4MB de Flash, conectividade Wi-Fi 802.11 b/g/n e Bluetooth v4.2 BR/EDR e BLE. Ideal para gateways IoT e automação residencial.",
    "priceCents": 4990,
    "stock": 45,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Compatível Arduino Uno R3 ATmega328P + Cabo USB",
    "slug": "arduino-uno-r3",
    "description": "Placa padrão para aprendizado e prototipagem eletrônica com 14 pinos digitais I/O (6 PWM), 6 entradas analógicas e cristal de 16MHz. Conector USB-B blindado para gravação rápida via IDE Arduino.",
    "priceCents": 5490,
    "stock": 30,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Raspberry Pi Pico W com Wi-Fi RP2040",
    "slug": "raspberry-pi-pico-w",
    "description": "Placa compacta com chip RP2040 dual ARM Cortex-M0+, 264KB de SRAM interna e conectividade sem fio 2.4GHz via chip Infineon CYW43439. Suporte nativo a MicroPython, CircuitPython e C/C++.",
    "priceCents": 6890,
    "stock": 25,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa de Desenvolvimento STM32F103C8T6 Blue Pill ARM Cortex-M3",
    "slug": "stm32-blue-pill",
    "description": "Microcontrolador ARM Cortex-M3 operando a 72MHz com 64KB de memória Flash e 20KB SRAM. Perfeito para projetos embarcados de baixo custo e alta performance.",
    "priceCents": 2990,
    "stock": 40,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Sensor de Temperatura e Umidade Digital DHT22 (AM2302)",
    "slug": "sensor-dht22-am2302",
    "description": "Sensor capacitivo digital de alta precisão. Faixa de temperatura de -40°C a +80°C (precisão ±0.5°C) e umidade de 0 a 100% RH (precisão ±2%). Comunicação em barra única 1-Wire.",
    "priceCents": 3290,
    "stock": 60,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Ultrassônico HC-SR04 5V",
    "slug": "sensor-ultrassonico-hc-sr04",
    "description": "Módulo medidor de distância por eco ultrassônico com alcance de 2cm a 400cm e precisão de até 3mm. Pinos de Trigger e Echo compatíveis com microcontroladores 5V e 3.3V com divisor.",
    "priceCents": 1490,
    "stock": 80,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Movimento e Presença PIR HC-SR501 Infravermelho",
    "slug": "sensor-pir-hc-sr501",
    "description": "Módulo sensor piroelétrico com ajuste de sensibilidade e tempo de retenção via trimpots. Ângulo de detecção cônico de 120 graus e alcance de até 7 metros.",
    "priceCents": 1250,
    "stock": 55,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Acelerômetro e Giroscópio 6-DOF MPU-6050 I2C",
    "slug": "modulo-mpu-6050",
    "description": "Combina acelerômetro de 3 eixos e giroscópio de 3 eixos com Digital Motion Processor (DMP) integrado. Interface de barramento I2C para robótica, drones e balanceamento.",
    "priceCents": 2190,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Display Gráfico OLED 0.96 Polegadas 128x64 I2C Azul/Amarelo",
    "slug": "display-oled-096-i2c",
    "description": "Tela OLED de alto contraste dispensando backlight externo, driver SSD1306 e comunicação I2C de 4 pinos (VCC, GND, SCL, SDA). Resolução de 128x64 pixels com baixo consumo.",
    "priceCents": 2690,
    "stock": 50,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 1 Canal com Isolamento Optoacoplado",
    "slug": "modulo-rele-1-canal-5v",
    "description": "Permite acionamento de cargas elétricas de até 250VAC 10A ou 30VDC 10A por sinais lógicos de 5V ou 3.3V, com isolamento óptico completo para proteção do microcontrolador.",
    "priceCents": 990,
    "stock": 100,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Micro Servo Motor TowerPro SG90 9g 180 Graus",
    "slug": "micro-servo-sg90",
    "description": "Servomotor compacto com torque de 1.8 kg.cm a 4.8V, engrenagens de nylon, rotação de 180 graus controlada por sinal PWM padrão de 50Hz. Acompanha hélices e parafusos de fixação.",
    "priceCents": 1590,
    "stock": 70,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 16x2 com Módulo Adaptador I2C Soldado",
    "slug": "display-lcd-1602-i2c",
    "description": "Display alfanumérico de 16 colunas por 2 linhas com fundo azul e escrita branca. Interface I2C PCF8574 com trimpot para ajuste de contraste embutido, economizando pinos I/O.",
    "priceCents": 2790,
    "stock": 38,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Protoboard 830 Pontos MB-102 com Linhas de Alimentação",
    "slug": "protoboard-830-pontos-mb102",
    "description": "Matriz de contato para montagem sem solda de circuitos eletrônicos, contendo 830 furos niquelados, base adesiva traseira e 4 trilhas de distribuição de energia.",
    "priceCents": 1990,
    "stock": 90,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Fêmea 20cm Multicoloridos",
    "slug": "kit-jumpers-macho-femea-40-unidades",
    "description": "Chicote destacável com 40 fios de cobre estanhado flexível e conectores DuPont 2.54mm macho em uma extremidade e fêmea na outra. Comprimento de 20cm.",
    "priceCents": 1190,
    "stock": 120,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Módulo Fonte de Alimentação para Protoboard MB-102 3.3V / 5V",
    "slug": "fonte-ajustavel-protoboard-mb102",
    "description": "Encaixe direto nos trilhos de alimentação da protoboard MB-102. Entrada DC 6.5V a 12V via conector P4 ou USB, com chaves seletoras independentes de 3.3V ou 5V por barramento.",
    "priceCents": 1390,
    "stock": 45,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Conversor Step-Down DC-DC LM2596 com Trimpot Multivoltas",
    "slug": "modulo-step-down-lm2596",
    "description": "Regulador de tensão chaveado de alto rendimento com entrada de 3.2V a 40V e saída regulável de 1.25V a 35V, corrente contínua de até 2A (pico 3A com dissipador).",
    "priceCents": 1090,
    "stock": 65,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "ESP32-S2 Mini",
    "slug": "esp32-s2-mini",
    "description": "Single-core Xtensa 32-bit LX7 até 240 MHz com USB OTG nativo e Wi-Fi 2.4GHz. Memória Flash: 4MB. SRAM: 320KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 4290,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S2 Mini - Kit 2x",
    "slug": "esp32-s2-mini-kit-2x",
    "description": "Single-core Xtensa 32-bit LX7 até 240 MHz com USB OTG nativo e Wi-Fi 2.4GHz. Especificação técnica: Memória Flash: 4MB, SRAM: 320KB. Kit 2x.",
    "priceCents": 8151,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S2 Mini - Kit 5x",
    "slug": "esp32-s2-mini-kit-5x",
    "description": "Single-core Xtensa 32-bit LX7 até 240 MHz com USB OTG nativo e Wi-Fi 2.4GHz. Especificação técnica: Memória Flash: 4MB, SRAM: 320KB. Kit 5x.",
    "priceCents": 19305,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S2 Mini - Versão com Barra de Pinos Soldada",
    "slug": "esp32-s2-mini-versao-com-barra-de-pinos-soldada",
    "description": "Single-core Xtensa 32-bit LX7 até 240 MHz com USB OTG nativo e Wi-Fi 2.4GHz. Especificação técnica: Memória Flash: 4MB, SRAM: 320KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 4934,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S2 Mini - Versão com Barra de Pinos Desoldada",
    "slug": "esp32-s2-mini-versao-com-barra-de-pinos-desoldada",
    "description": "Single-core Xtensa 32-bit LX7 até 240 MHz com USB OTG nativo e Wi-Fi 2.4GHz. Especificação técnica: Memória Flash: 4MB, SRAM: 320KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 4290,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S3 DevKitC-1 Dual-Core",
    "slug": "esp32-s3-devkitc-1-dual-core",
    "description": "Dual-core LX7 com instruções vetoriais para Inteligência Artificial, Wi-Fi e BLE 5.0. Memória Flash: 8MB. SRAM: 512KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 6290,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S3 DevKitC-1 Dual-Core - Kit 2x",
    "slug": "esp32-s3-devkitc-1-dual-core-kit-2x",
    "description": "Dual-core LX7 com instruções vetoriais para Inteligência Artificial, Wi-Fi e BLE 5.0. Especificação técnica: Memória Flash: 8MB, SRAM: 512KB. Kit 2x.",
    "priceCents": 11951,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S3 DevKitC-1 Dual-Core - Kit 5x",
    "slug": "esp32-s3-devkitc-1-dual-core-kit-5x",
    "description": "Dual-core LX7 com instruções vetoriais para Inteligência Artificial, Wi-Fi e BLE 5.0. Especificação técnica: Memória Flash: 8MB, SRAM: 512KB. Kit 5x.",
    "priceCents": 28305,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S3 DevKitC-1 Dual-Core - Versão com Barra de Pinos Soldada",
    "slug": "esp32-s3-devkitc-1-dual-core-versao-com-barra-de-pinos-soldada",
    "description": "Dual-core LX7 com instruções vetoriais para Inteligência Artificial, Wi-Fi e BLE 5.0. Especificação técnica: Memória Flash: 8MB, SRAM: 512KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 7233,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-S3 DevKitC-1 Dual-Core - Versão com Barra de Pinos Desoldada",
    "slug": "esp32-s3-devkitc-1-dual-core-versao-com-barra-de-pinos-desoldada",
    "description": "Dual-core LX7 com instruções vetoriais para Inteligência Artificial, Wi-Fi e BLE 5.0. Especificação técnica: Memória Flash: 8MB, SRAM: 512KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 6290,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-C3 SuperMini RISC-V",
    "slug": "esp32-c3-supermini-risc-v",
    "description": "Arquitetura aberta RISC-V de 32-bit 160MHz com baixíssimo consumo em modo Deep Sleep. Memória Flash: 4MB. SRAM: 400KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 2890,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-C3 SuperMini RISC-V - Kit 2x",
    "slug": "esp32-c3-supermini-risc-v-kit-2x",
    "description": "Arquitetura aberta RISC-V de 32-bit 160MHz com baixíssimo consumo em modo Deep Sleep. Especificação técnica: Memória Flash: 4MB, SRAM: 400KB. Kit 2x.",
    "priceCents": 5491,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-C3 SuperMini RISC-V - Kit 5x",
    "slug": "esp32-c3-supermini-risc-v-kit-5x",
    "description": "Arquitetura aberta RISC-V de 32-bit 160MHz com baixíssimo consumo em modo Deep Sleep. Especificação técnica: Memória Flash: 4MB, SRAM: 400KB. Kit 5x.",
    "priceCents": 13005,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-C3 SuperMini RISC-V - Versão com Barra de Pinos Soldada",
    "slug": "esp32-c3-supermini-risc-v-versao-com-barra-de-pinos-soldada",
    "description": "Arquitetura aberta RISC-V de 32-bit 160MHz com baixíssimo consumo em modo Deep Sleep. Especificação técnica: Memória Flash: 4MB, SRAM: 400KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 3323,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-C3 SuperMini RISC-V - Versão com Barra de Pinos Desoldada",
    "slug": "esp32-c3-supermini-risc-v-versao-com-barra-de-pinos-desoldada",
    "description": "Arquitetura aberta RISC-V de 32-bit 160MHz com baixíssimo consumo em modo Deep Sleep. Especificação técnica: Memória Flash: 4MB, SRAM: 400KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 2890,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-CAM com Módulo Câmera OV2640 2MP",
    "slug": "esp32-cam-com-modulo-camera-ov2640-2mp",
    "description": "Módulo com slot para cartão MicroSD, Flash LED e câmera OV2640 para streaming de vídeo e visão computacional. Memória Flash: 4MB. SRAM: 520KB + 4MB PSRAM. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 5990,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-CAM com Módulo Câmera OV2640 2MP - Kit 2x",
    "slug": "esp32-cam-com-modulo-camera-ov2640-2mp-kit-2x",
    "description": "Módulo com slot para cartão MicroSD, Flash LED e câmera OV2640 para streaming de vídeo e visão computacional. Especificação técnica: Memória Flash: 4MB, SRAM: 520KB + 4MB PSRAM. Kit 2x.",
    "priceCents": 11381,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-CAM com Módulo Câmera OV2640 2MP - Kit 5x",
    "slug": "esp32-cam-com-modulo-camera-ov2640-2mp-kit-5x",
    "description": "Módulo com slot para cartão MicroSD, Flash LED e câmera OV2640 para streaming de vídeo e visão computacional. Especificação técnica: Memória Flash: 4MB, SRAM: 520KB + 4MB PSRAM. Kit 5x.",
    "priceCents": 26955,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-CAM com Módulo Câmera OV2640 2MP - Versão com Barra de Pinos Soldada",
    "slug": "esp32-cam-com-modulo-camera-ov2640-2mp-versao-com-barra-de-pinos-soldada",
    "description": "Módulo com slot para cartão MicroSD, Flash LED e câmera OV2640 para streaming de vídeo e visão computacional. Especificação técnica: Memória Flash: 4MB, SRAM: 520KB + 4MB PSRAM. Versão com Barra de Pinos Soldada.",
    "priceCents": 6888,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "ESP32-CAM com Módulo Câmera OV2640 2MP - Versão com Barra de Pinos Desoldada",
    "slug": "esp32-cam-com-modulo-camera-ov2640-2mp-versao-com-barra-de-pinos-desoldada",
    "description": "Módulo com slot para cartão MicroSD, Flash LED e câmera OV2640 para streaming de vídeo e visão computacional. Especificação técnica: Memória Flash: 4MB, SRAM: 520KB + 4MB PSRAM. Versão com Barra de Pinos Desoldada.",
    "priceCents": 5990,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "NodeMCU V3 ESP8266 ESP-12E CH340",
    "slug": "nodemcu-v3-esp8266-esp-12e-ch340",
    "description": "Clássica placa para automação residencial IoT com Wi-Fi 802.11 b/g/n e interface USB CH340. Memória Flash: 4MB. SRAM: 80KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 2990,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "NodeMCU V3 ESP8266 ESP-12E CH340 - Kit 2x",
    "slug": "nodemcu-v3-esp8266-esp-12e-ch340-kit-2x",
    "description": "Clássica placa para automação residencial IoT com Wi-Fi 802.11 b/g/n e interface USB CH340. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Kit 2x.",
    "priceCents": 5681,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "NodeMCU V3 ESP8266 ESP-12E CH340 - Kit 5x",
    "slug": "nodemcu-v3-esp8266-esp-12e-ch340-kit-5x",
    "description": "Clássica placa para automação residencial IoT com Wi-Fi 802.11 b/g/n e interface USB CH340. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Kit 5x.",
    "priceCents": 13455,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "NodeMCU V3 ESP8266 ESP-12E CH340 - Versão com Barra de Pinos Soldada",
    "slug": "nodemcu-v3-esp8266-esp-12e-ch340-versao-com-barra-de-pinos-soldada",
    "description": "Clássica placa para automação residencial IoT com Wi-Fi 802.11 b/g/n e interface USB CH340. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 3438,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "NodeMCU V3 ESP8266 ESP-12E CH340 - Versão com Barra de Pinos Desoldada",
    "slug": "nodemcu-v3-esp8266-esp-12e-ch340-versao-com-barra-de-pinos-desoldada",
    "description": "Clássica placa para automação residencial IoT com Wi-Fi 802.11 b/g/n e interface USB CH340. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 2990,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Wemos D1 Mini ESP8266 Compacta",
    "slug": "wemos-d1-mini-esp8266-compacta",
    "description": "Fator de forma reduzido compatível com shields empilháveis e gravação Micro-USB. Memória Flash: 4MB. SRAM: 80KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 2490,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Wemos D1 Mini ESP8266 Compacta - Kit 2x",
    "slug": "wemos-d1-mini-esp8266-compacta-kit-2x",
    "description": "Fator de forma reduzido compatível com shields empilháveis e gravação Micro-USB. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Kit 2x.",
    "priceCents": 4731,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Wemos D1 Mini ESP8266 Compacta - Kit 5x",
    "slug": "wemos-d1-mini-esp8266-compacta-kit-5x",
    "description": "Fator de forma reduzido compatível com shields empilháveis e gravação Micro-USB. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Kit 5x.",
    "priceCents": 11205,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Wemos D1 Mini ESP8266 Compacta - Versão com Barra de Pinos Soldada",
    "slug": "wemos-d1-mini-esp8266-compacta-versao-com-barra-de-pinos-soldada",
    "description": "Fator de forma reduzido compatível com shields empilháveis e gravação Micro-USB. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 2864,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Wemos D1 Mini ESP8266 Compacta - Versão com Barra de Pinos Desoldada",
    "slug": "wemos-d1-mini-esp8266-compacta-versao-com-barra-de-pinos-desoldada",
    "description": "Fator de forma reduzido compatível com shields empilháveis e gravação Micro-USB. Especificação técnica: Memória Flash: 4MB, SRAM: 80KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 2490,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Mega 2560 R3 ATmega2560",
    "slug": "arduino-mega-2560-r3-atmega2560",
    "description": "Placa expandida com 54 pinos digitais I/O, 16 entradas analógicas e 4 portas UART seriais de hardware. Memória Flash: 256KB. SRAM: 8KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 8990,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Mega 2560 R3 ATmega2560 - Kit 2x",
    "slug": "arduino-mega-2560-r3-atmega2560-kit-2x",
    "description": "Placa expandida com 54 pinos digitais I/O, 16 entradas analógicas e 4 portas UART seriais de hardware. Especificação técnica: Memória Flash: 256KB, SRAM: 8KB. Kit 2x.",
    "priceCents": 17081,
    "stock": 28,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Mega 2560 R3 ATmega2560 - Kit 5x",
    "slug": "arduino-mega-2560-r3-atmega2560-kit-5x",
    "description": "Placa expandida com 54 pinos digitais I/O, 16 entradas analógicas e 4 portas UART seriais de hardware. Especificação técnica: Memória Flash: 256KB, SRAM: 8KB. Kit 5x.",
    "priceCents": 40455,
    "stock": 21,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Mega 2560 R3 ATmega2560 - Versão com Barra de Pinos Soldada",
    "slug": "arduino-mega-2560-r3-atmega2560-versao-com-barra-de-pinos-soldada",
    "description": "Placa expandida com 54 pinos digitais I/O, 16 entradas analógicas e 4 portas UART seriais de hardware. Especificação técnica: Memória Flash: 256KB, SRAM: 8KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 10339,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Mega 2560 R3 ATmega2560 - Versão com Barra de Pinos Desoldada",
    "slug": "arduino-mega-2560-r3-atmega2560-versao-com-barra-de-pinos-desoldada",
    "description": "Placa expandida com 54 pinos digitais I/O, 16 entradas analógicas e 4 portas UART seriais de hardware. Especificação técnica: Memória Flash: 256KB, SRAM: 8KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 8990,
    "stock": 42,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P 5V 16MHz Mini-USB",
    "slug": "arduino-nano-v3-atmega328p-5v-16mhz-mini-usb",
    "description": "Versão compacta com pinagem DIP para encaixe direto em protoboard MB-102. Memória Flash: 32KB. SRAM: 2KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 2790,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P 5V 16MHz Mini-USB - Kit 2x",
    "slug": "arduino-nano-v3-atmega328p-5v-16mhz-mini-usb-kit-2x",
    "description": "Versão compacta com pinagem DIP para encaixe direto em protoboard MB-102. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 2x.",
    "priceCents": 5301,
    "stock": 28,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P 5V 16MHz Mini-USB - Kit 5x",
    "slug": "arduino-nano-v3-atmega328p-5v-16mhz-mini-usb-kit-5x",
    "description": "Versão compacta com pinagem DIP para encaixe direto em protoboard MB-102. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 5x.",
    "priceCents": 12555,
    "stock": 21,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P 5V 16MHz Mini-USB - Versão com Barra de Pinos Soldada",
    "slug": "arduino-nano-v3-atmega328p-5v-16mhz-mini-usb-versao-com-barra-de-pinos-soldada",
    "description": "Versão compacta com pinagem DIP para encaixe direto em protoboard MB-102. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 3208,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P 5V 16MHz Mini-USB - Versão com Barra de Pinos Desoldada",
    "slug": "arduino-nano-v3-atmega328p-5v-16mhz-mini-usb-versao-com-barra-de-pinos-desoldada",
    "description": "Versão compacta com pinagem DIP para encaixe direto em protoboard MB-102. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 2790,
    "stock": 42,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P com Conector Type-C",
    "slug": "arduino-nano-v3-atmega328p-com-conector-type-c",
    "description": "Conector USB-C moderno e conversor CH340 para fácil integração com cabos de smartphones. Memória Flash: 32KB. SRAM: 2KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 2990,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P com Conector Type-C - Kit 2x",
    "slug": "arduino-nano-v3-atmega328p-com-conector-type-c-kit-2x",
    "description": "Conector USB-C moderno e conversor CH340 para fácil integração com cabos de smartphones. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 2x.",
    "priceCents": 5681,
    "stock": 28,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P com Conector Type-C - Kit 5x",
    "slug": "arduino-nano-v3-atmega328p-com-conector-type-c-kit-5x",
    "description": "Conector USB-C moderno e conversor CH340 para fácil integração com cabos de smartphones. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 5x.",
    "priceCents": 13455,
    "stock": 21,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P com Conector Type-C - Versão com Barra de Pinos Soldada",
    "slug": "arduino-nano-v3-atmega328p-com-conector-type-c-versao-com-barra-de-pinos-soldada",
    "description": "Conector USB-C moderno e conversor CH340 para fácil integração com cabos de smartphones. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 3438,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Nano V3 ATmega328P com Conector Type-C - Versão com Barra de Pinos Desoldada",
    "slug": "arduino-nano-v3-atmega328p-com-conector-type-c-versao-com-barra-de-pinos-desoldada",
    "description": "Conector USB-C moderno e conversor CH340 para fácil integração com cabos de smartphones. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 2990,
    "stock": 42,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 5V 16MHz ATmega328P",
    "slug": "arduino-pro-mini-5v-16mhz-atmega328p",
    "description": "Placa ultraleve sem conversor USB embutido, ideal para projetos finais compactos e embarcados. Memória Flash: 32KB. SRAM: 2KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 1990,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 5V 16MHz ATmega328P - Kit 2x",
    "slug": "arduino-pro-mini-5v-16mhz-atmega328p-kit-2x",
    "description": "Placa ultraleve sem conversor USB embutido, ideal para projetos finais compactos e embarcados. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 2x.",
    "priceCents": 3781,
    "stock": 28,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 5V 16MHz ATmega328P - Kit 5x",
    "slug": "arduino-pro-mini-5v-16mhz-atmega328p-kit-5x",
    "description": "Placa ultraleve sem conversor USB embutido, ideal para projetos finais compactos e embarcados. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 5x.",
    "priceCents": 8955,
    "stock": 21,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 5V 16MHz ATmega328P - Versão com Barra de Pinos Soldada",
    "slug": "arduino-pro-mini-5v-16mhz-atmega328p-versao-com-barra-de-pinos-soldada",
    "description": "Placa ultraleve sem conversor USB embutido, ideal para projetos finais compactos e embarcados. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 2289,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 5V 16MHz ATmega328P - Versão com Barra de Pinos Desoldada",
    "slug": "arduino-pro-mini-5v-16mhz-atmega328p-versao-com-barra-de-pinos-desoldada",
    "description": "Placa ultraleve sem conversor USB embutido, ideal para projetos finais compactos e embarcados. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 1990,
    "stock": 42,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 3.3V 8MHz Low Power",
    "slug": "arduino-pro-mini-3-3v-8mhz-low-power",
    "description": "Operação nativa a 3.3V para alimentação direta por bateria LiPo de 3.7V. Memória Flash: 32KB. SRAM: 2KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 2190,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 3.3V 8MHz Low Power - Kit 2x",
    "slug": "arduino-pro-mini-3-3v-8mhz-low-power-kit-2x",
    "description": "Operação nativa a 3.3V para alimentação direta por bateria LiPo de 3.7V. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 2x.",
    "priceCents": 4161,
    "stock": 28,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 3.3V 8MHz Low Power - Kit 5x",
    "slug": "arduino-pro-mini-3-3v-8mhz-low-power-kit-5x",
    "description": "Operação nativa a 3.3V para alimentação direta por bateria LiPo de 3.7V. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Kit 5x.",
    "priceCents": 9855,
    "stock": 21,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 3.3V 8MHz Low Power - Versão com Barra de Pinos Soldada",
    "slug": "arduino-pro-mini-3-3v-8mhz-low-power-versao-com-barra-de-pinos-soldada",
    "description": "Operação nativa a 3.3V para alimentação direta por bateria LiPo de 3.7V. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 2519,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Pro Mini 3.3V 8MHz Low Power - Versão com Barra de Pinos Desoldada",
    "slug": "arduino-pro-mini-3-3v-8mhz-low-power-versao-com-barra-de-pinos-desoldada",
    "description": "Operação nativa a 3.3V para alimentação direta por bateria LiPo de 3.7V. Especificação técnica: Memória Flash: 32KB, SRAM: 2KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 2190,
    "stock": 42,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Leonardo R3 ATmega32U4",
    "slug": "arduino-leonardo-r3-atmega32u4",
    "description": "Comunicação USB nativa permitindo emulação direta de teclado, mouse e dispositivos HID. Memória Flash: 32KB. SRAM: 2.5KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 4790,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Leonardo R3 ATmega32U4 - Kit 2x",
    "slug": "arduino-leonardo-r3-atmega32u4-kit-2x",
    "description": "Comunicação USB nativa permitindo emulação direta de teclado, mouse e dispositivos HID. Especificação técnica: Memória Flash: 32KB, SRAM: 2.5KB. Kit 2x.",
    "priceCents": 9101,
    "stock": 28,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Leonardo R3 ATmega32U4 - Kit 5x",
    "slug": "arduino-leonardo-r3-atmega32u4-kit-5x",
    "description": "Comunicação USB nativa permitindo emulação direta de teclado, mouse e dispositivos HID. Especificação técnica: Memória Flash: 32KB, SRAM: 2.5KB. Kit 5x.",
    "priceCents": 21555,
    "stock": 21,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Leonardo R3 ATmega32U4 - Versão com Barra de Pinos Soldada",
    "slug": "arduino-leonardo-r3-atmega32u4-versao-com-barra-de-pinos-soldada",
    "description": "Comunicação USB nativa permitindo emulação direta de teclado, mouse e dispositivos HID. Especificação técnica: Memória Flash: 32KB, SRAM: 2.5KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 5509,
    "stock": 35,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Leonardo R3 ATmega32U4 - Versão com Barra de Pinos Desoldada",
    "slug": "arduino-leonardo-r3-atmega32u4-versao-com-barra-de-pinos-desoldada",
    "description": "Comunicação USB nativa permitindo emulação direta de teclado, mouse e dispositivos HID. Especificação técnica: Memória Flash: 32KB, SRAM: 2.5KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 4790,
    "stock": 42,
    "imageUrl": "/images/arduino-uno.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Pico RP2040 Dual ARM Cortex-M0+",
    "slug": "raspberry-pi-pico-rp2040-dual-arm-cortex-m0",
    "description": "Microcontrolador da fundação Raspberry Pi com 26 pinos GPIO multifuncionais e 8 blocos PIO. Memória Flash: 2MB. SRAM: 264KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 3890,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Pico RP2040 Dual ARM Cortex-M0+ - Kit 2x",
    "slug": "raspberry-pi-pico-rp2040-dual-arm-cortex-m0-kit-2x",
    "description": "Microcontrolador da fundação Raspberry Pi com 26 pinos GPIO multifuncionais e 8 blocos PIO. Especificação técnica: Memória Flash: 2MB, SRAM: 264KB. Kit 2x.",
    "priceCents": 7391,
    "stock": 28,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Pico RP2040 Dual ARM Cortex-M0+ - Kit 5x",
    "slug": "raspberry-pi-pico-rp2040-dual-arm-cortex-m0-kit-5x",
    "description": "Microcontrolador da fundação Raspberry Pi com 26 pinos GPIO multifuncionais e 8 blocos PIO. Especificação técnica: Memória Flash: 2MB, SRAM: 264KB. Kit 5x.",
    "priceCents": 17505,
    "stock": 21,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Pico RP2040 Dual ARM Cortex-M0+ - Versão com Barra de Pinos Soldada",
    "slug": "raspberry-pi-pico-rp2040-dual-arm-cortex-m0-versao-com-barra-de-pinos-soldada",
    "description": "Microcontrolador da fundação Raspberry Pi com 26 pinos GPIO multifuncionais e 8 blocos PIO. Especificação técnica: Memória Flash: 2MB, SRAM: 264KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 4474,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Pico RP2040 Dual ARM Cortex-M0+ - Versão com Barra de Pinos Desoldada",
    "slug": "raspberry-pi-pico-rp2040-dual-arm-cortex-m0-versao-com-barra-de-pinos-desoldada",
    "description": "Microcontrolador da fundação Raspberry Pi com 26 pinos GPIO multifuncionais e 8 blocos PIO. Especificação técnica: Memória Flash: 2MB, SRAM: 264KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 3890,
    "stock": 42,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Zero 2 W Quad-Core 64-bit 512MB",
    "slug": "raspberry-pi-zero-2-w-quad-core-64-bit-512mb",
    "description": "Computador de placa única compacto com processador ARM Cortex-A53 a 1.0GHz, Wi-Fi e Bluetooth. Memória Flash: MicroSD. SRAM: 512KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 19900,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Zero 2 W Quad-Core 64-bit 512MB - Kit 2x",
    "slug": "raspberry-pi-zero-2-w-quad-core-64-bit-512mb-kit-2x",
    "description": "Computador de placa única compacto com processador ARM Cortex-A53 a 1.0GHz, Wi-Fi e Bluetooth. Especificação técnica: Memória Flash: MicroSD, SRAM: 512KB. Kit 2x.",
    "priceCents": 37810,
    "stock": 28,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Zero 2 W Quad-Core 64-bit 512MB - Kit 5x",
    "slug": "raspberry-pi-zero-2-w-quad-core-64-bit-512mb-kit-5x",
    "description": "Computador de placa única compacto com processador ARM Cortex-A53 a 1.0GHz, Wi-Fi e Bluetooth. Especificação técnica: Memória Flash: MicroSD, SRAM: 512KB. Kit 5x.",
    "priceCents": 89550,
    "stock": 21,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Zero 2 W Quad-Core 64-bit 512MB - Versão com Barra de Pinos Soldada",
    "slug": "raspberry-pi-zero-2-w-quad-core-64-bit-512mb-versao-com-barra-de-pinos-soldada",
    "description": "Computador de placa única compacto com processador ARM Cortex-A53 a 1.0GHz, Wi-Fi e Bluetooth. Especificação técnica: Memória Flash: MicroSD, SRAM: 512KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 22885,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Raspberry Pi Zero 2 W Quad-Core 64-bit 512MB - Versão com Barra de Pinos Desoldada",
    "slug": "raspberry-pi-zero-2-w-quad-core-64-bit-512mb-versao-com-barra-de-pinos-desoldada",
    "description": "Computador de placa única compacto com processador ARM Cortex-A53 a 1.0GHz, Wi-Fi e Bluetooth. Especificação técnica: Memória Flash: MicroSD, SRAM: 512KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 19900,
    "stock": 42,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F401CCU6 Black Pill ARM Cortex-M4 84MHz",
    "slug": "stm32f401ccu6-black-pill-arm-cortex-m4-84mhz",
    "description": "FPU de precisão simples com DSP integrado e conector USB Type-C de alta velocidade. Memória Flash: 256KB. SRAM: 64KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 3890,
    "stock": 35,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F401CCU6 Black Pill ARM Cortex-M4 84MHz - Kit 2x",
    "slug": "stm32f401ccu6-black-pill-arm-cortex-m4-84mhz-kit-2x",
    "description": "FPU de precisão simples com DSP integrado e conector USB Type-C de alta velocidade. Especificação técnica: Memória Flash: 256KB, SRAM: 64KB. Kit 2x.",
    "priceCents": 7391,
    "stock": 28,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F401CCU6 Black Pill ARM Cortex-M4 84MHz - Kit 5x",
    "slug": "stm32f401ccu6-black-pill-arm-cortex-m4-84mhz-kit-5x",
    "description": "FPU de precisão simples com DSP integrado e conector USB Type-C de alta velocidade. Especificação técnica: Memória Flash: 256KB, SRAM: 64KB. Kit 5x.",
    "priceCents": 17505,
    "stock": 21,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F401CCU6 Black Pill ARM Cortex-M4 84MHz - Versão com Barra de Pinos Soldada",
    "slug": "stm32f401ccu6-black-pill-arm-cortex-m4-84mhz-versao-com-barra-de-pinos-soldada",
    "description": "FPU de precisão simples com DSP integrado e conector USB Type-C de alta velocidade. Especificação técnica: Memória Flash: 256KB, SRAM: 64KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 4474,
    "stock": 35,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F401CCU6 Black Pill ARM Cortex-M4 84MHz - Versão com Barra de Pinos Desoldada",
    "slug": "stm32f401ccu6-black-pill-arm-cortex-m4-84mhz-versao-com-barra-de-pinos-desoldada",
    "description": "FPU de precisão simples com DSP integrado e conector USB Type-C de alta velocidade. Especificação técnica: Memória Flash: 256KB, SRAM: 64KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 3890,
    "stock": 42,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F411CEU6 Black Pill ARM Cortex-M4 100MHz",
    "slug": "stm32f411ceu6-black-pill-arm-cortex-m4-100mhz",
    "description": "Mais memória e clock de 100MHz para aplicações avançadas de áudio digital e robótica. Memória Flash: 512KB. SRAM: 128KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 4690,
    "stock": 35,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F411CEU6 Black Pill ARM Cortex-M4 100MHz - Kit 2x",
    "slug": "stm32f411ceu6-black-pill-arm-cortex-m4-100mhz-kit-2x",
    "description": "Mais memória e clock de 100MHz para aplicações avançadas de áudio digital e robótica. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Kit 2x.",
    "priceCents": 8911,
    "stock": 28,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F411CEU6 Black Pill ARM Cortex-M4 100MHz - Kit 5x",
    "slug": "stm32f411ceu6-black-pill-arm-cortex-m4-100mhz-kit-5x",
    "description": "Mais memória e clock de 100MHz para aplicações avançadas de áudio digital e robótica. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Kit 5x.",
    "priceCents": 21105,
    "stock": 21,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F411CEU6 Black Pill ARM Cortex-M4 100MHz - Versão com Barra de Pinos Soldada",
    "slug": "stm32f411ceu6-black-pill-arm-cortex-m4-100mhz-versao-com-barra-de-pinos-soldada",
    "description": "Mais memória e clock de 100MHz para aplicações avançadas de áudio digital e robótica. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 5394,
    "stock": 35,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "STM32F411CEU6 Black Pill ARM Cortex-M4 100MHz - Versão com Barra de Pinos Desoldada",
    "slug": "stm32f411ceu6-black-pill-arm-cortex-m4-100mhz-versao-com-barra-de-pinos-desoldada",
    "description": "Mais memória e clock de 100MHz para aplicações avançadas de áudio digital e robótica. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 4690,
    "stock": 42,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Módulo Digispark ATtiny85 USB Mini",
    "slug": "modulo-digispark-attiny85-usb-mini",
    "description": "Microcontrolador AVR minúsculo conectável diretamente na porta USB do computador com 6 pinos I/O. Memória Flash: 8KB. SRAM: 512B. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 1690,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Módulo Digispark ATtiny85 USB Mini - Kit 2x",
    "slug": "modulo-digispark-attiny85-usb-mini-kit-2x",
    "description": "Microcontrolador AVR minúsculo conectável diretamente na porta USB do computador com 6 pinos I/O. Especificação técnica: Memória Flash: 8KB, SRAM: 512B. Kit 2x.",
    "priceCents": 3211,
    "stock": 28,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Módulo Digispark ATtiny85 USB Mini - Kit 5x",
    "slug": "modulo-digispark-attiny85-usb-mini-kit-5x",
    "description": "Microcontrolador AVR minúsculo conectável diretamente na porta USB do computador com 6 pinos I/O. Especificação técnica: Memória Flash: 8KB, SRAM: 512B. Kit 5x.",
    "priceCents": 7605,
    "stock": 21,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Módulo Digispark ATtiny85 USB Mini - Versão com Barra de Pinos Soldada",
    "slug": "modulo-digispark-attiny85-usb-mini-versao-com-barra-de-pinos-soldada",
    "description": "Microcontrolador AVR minúsculo conectável diretamente na porta USB do computador com 6 pinos I/O. Especificação técnica: Memória Flash: 8KB, SRAM: 512B. Versão com Barra de Pinos Soldada.",
    "priceCents": 1943,
    "stock": 35,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Módulo Digispark ATtiny85 USB Mini - Versão com Barra de Pinos Desoldada",
    "slug": "modulo-digispark-attiny85-usb-mini-versao-com-barra-de-pinos-desoldada",
    "description": "Microcontrolador AVR minúsculo conectável diretamente na porta USB do computador com 6 pinos I/O. Especificação técnica: Memória Flash: 8KB, SRAM: 512B. Versão com Barra de Pinos Desoldada.",
    "priceCents": 1690,
    "stock": 42,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa de Desenvolvimento Teensy 4.0 600MHz ARM Cortex-M7",
    "slug": "placa-de-desenvolvimento-teensy-4-0-600mhz-arm-cortex-m7",
    "description": "Potência extrema de processamento para processamento de sinais em tempo real e sintetizadores. Memória Flash: 2MB. SRAM: 1MB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 18900,
    "stock": 35,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa de Desenvolvimento Teensy 4.0 600MHz ARM Cortex-M7 - Kit 2x",
    "slug": "placa-de-desenvolvimento-teensy-4-0-600mhz-arm-cortex-m7-kit-2x",
    "description": "Potência extrema de processamento para processamento de sinais em tempo real e sintetizadores. Especificação técnica: Memória Flash: 2MB, SRAM: 1MB. Kit 2x.",
    "priceCents": 35910,
    "stock": 28,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa de Desenvolvimento Teensy 4.0 600MHz ARM Cortex-M7 - Kit 5x",
    "slug": "placa-de-desenvolvimento-teensy-4-0-600mhz-arm-cortex-m7-kit-5x",
    "description": "Potência extrema de processamento para processamento de sinais em tempo real e sintetizadores. Especificação técnica: Memória Flash: 2MB, SRAM: 1MB. Kit 5x.",
    "priceCents": 85050,
    "stock": 21,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa de Desenvolvimento Teensy 4.0 600MHz ARM Cortex-M7 - Versão com Barra de Pinos Soldada",
    "slug": "placa-de-desenvolvimento-teensy-4-0-600mhz-arm-cortex-m7-versao-com-barra-de-pinos-soldada",
    "description": "Potência extrema de processamento para processamento de sinais em tempo real e sintetizadores. Especificação técnica: Memória Flash: 2MB, SRAM: 1MB. Versão com Barra de Pinos Soldada.",
    "priceCents": 21735,
    "stock": 35,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa de Desenvolvimento Teensy 4.0 600MHz ARM Cortex-M7 - Versão com Barra de Pinos Desoldada",
    "slug": "placa-de-desenvolvimento-teensy-4-0-600mhz-arm-cortex-m7-versao-com-barra-de-pinos-desoldada",
    "description": "Potência extrema de processamento para processamento de sinais em tempo real e sintetizadores. Especificação técnica: Memória Flash: 2MB, SRAM: 1MB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 18900,
    "stock": 42,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Seeed Studio XIAO SAMD21 Cortex-M0+",
    "slug": "placa-seeed-studio-xiao-samd21-cortex-m0",
    "description": "Menor placa do ecossistema Arduino com conector USB Tipo C e 14 pinos I/O. Memória Flash: 256KB. SRAM: 32KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 4990,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Seeed Studio XIAO SAMD21 Cortex-M0+ - Kit 2x",
    "slug": "placa-seeed-studio-xiao-samd21-cortex-m0-kit-2x",
    "description": "Menor placa do ecossistema Arduino com conector USB Tipo C e 14 pinos I/O. Especificação técnica: Memória Flash: 256KB, SRAM: 32KB. Kit 2x.",
    "priceCents": 9481,
    "stock": 28,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Seeed Studio XIAO SAMD21 Cortex-M0+ - Kit 5x",
    "slug": "placa-seeed-studio-xiao-samd21-cortex-m0-kit-5x",
    "description": "Menor placa do ecossistema Arduino com conector USB Tipo C e 14 pinos I/O. Especificação técnica: Memória Flash: 256KB, SRAM: 32KB. Kit 5x.",
    "priceCents": 22455,
    "stock": 21,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Seeed Studio XIAO SAMD21 Cortex-M0+ - Versão com Barra de Pinos Soldada",
    "slug": "placa-seeed-studio-xiao-samd21-cortex-m0-versao-com-barra-de-pinos-soldada",
    "description": "Menor placa do ecossistema Arduino com conector USB Tipo C e 14 pinos I/O. Especificação técnica: Memória Flash: 256KB, SRAM: 32KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 5739,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa Seeed Studio XIAO SAMD21 Cortex-M0+ - Versão com Barra de Pinos Desoldada",
    "slug": "placa-seeed-studio-xiao-samd21-cortex-m0-versao-com-barra-de-pinos-desoldada",
    "description": "Menor placa do ecossistema Arduino com conector USB Tipo C e 14 pinos I/O. Especificação técnica: Memória Flash: 256KB, SRAM: 32KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 4990,
    "stock": 42,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa BBC micro:bit V2.2 com Alto-Falante e Microfone",
    "slug": "placa-bbc-micro-bit-v2-2-com-alto-falante-e-microfone",
    "description": "Placa educacional com matriz de LEDs 5x5, rádio 2.4GHz, sensores de bússola e toque capacitivo. Memória Flash: 512KB. SRAM: 128KB. Tensão de operação regulada internamente para 3.3V/5V.",
    "priceCents": 17900,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa BBC micro:bit V2.2 com Alto-Falante e Microfone - Kit 2x",
    "slug": "placa-bbc-micro-bit-v2-2-com-alto-falante-e-microfone-kit-2x",
    "description": "Placa educacional com matriz de LEDs 5x5, rádio 2.4GHz, sensores de bússola e toque capacitivo. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Kit 2x.",
    "priceCents": 34010,
    "stock": 28,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa BBC micro:bit V2.2 com Alto-Falante e Microfone - Kit 5x",
    "slug": "placa-bbc-micro-bit-v2-2-com-alto-falante-e-microfone-kit-5x",
    "description": "Placa educacional com matriz de LEDs 5x5, rádio 2.4GHz, sensores de bússola e toque capacitivo. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Kit 5x.",
    "priceCents": 80550,
    "stock": 21,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa BBC micro:bit V2.2 com Alto-Falante e Microfone - Versão com Barra de Pinos Soldada",
    "slug": "placa-bbc-micro-bit-v2-2-com-alto-falante-e-microfone-versao-com-barra-de-pinos-soldada",
    "description": "Placa educacional com matriz de LEDs 5x5, rádio 2.4GHz, sensores de bússola e toque capacitivo. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Versão com Barra de Pinos Soldada.",
    "priceCents": 20585,
    "stock": 35,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Placa BBC micro:bit V2.2 com Alto-Falante e Microfone - Versão com Barra de Pinos Desoldada",
    "slug": "placa-bbc-micro-bit-v2-2-com-alto-falante-e-microfone-versao-com-barra-de-pinos-desoldada",
    "description": "Placa educacional com matriz de LEDs 5x5, rádio 2.4GHz, sensores de bússola e toque capacitivo. Especificação técnica: Memória Flash: 512KB, SRAM: 128KB. Versão com Barra de Pinos Desoldada.",
    "priceCents": 17900,
    "stock": 42,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Sensor de Temperatura e Umidade DHT11",
    "slug": "sensor-de-temperatura-e-umidade-dht11",
    "description": "Medição de temperatura de 0 a 50°C e umidade de 20 a 90% RH via comunicação digital de fio único.",
    "priceCents": 1190,
    "stock": 50,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura e Umidade DHT11 (Kit com 3 Unidades)",
    "slug": "sensor-de-temperatura-e-umidade-dht11-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Medição de temperatura de 0 a 50°C e umidade de 20 a 90% RH via comunicação digital de fio único.",
    "priceCents": 3273,
    "stock": 25,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura e Umidade DHT11 com Cabos DuPont Conectores",
    "slug": "sensor-de-temperatura-e-umidade-dht11-com-cabos-dupont-conectores",
    "description": "Medição de temperatura de 0 a 50°C e umidade de 20 a 90% RH via comunicação digital de fio único. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1640,
    "stock": 35,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura Digital DS18B20 1-Wire TO-92",
    "slug": "sensor-de-temperatura-digital-ds18b20-1-wire-to-92",
    "description": "Comunicação 1-Wire em barramento único com resolução programável de 9 a 12 bits e precisão de ±0.5°C.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura Digital DS18B20 1-Wire TO-92 (Kit com 3 Unidades)",
    "slug": "sensor-de-temperatura-digital-ds18b20-1-wire-to-92-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Comunicação 1-Wire em barramento único com resolução programável de 9 a 12 bits e precisão de ±0.5°C.",
    "priceCents": 2723,
    "stock": 25,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura Digital DS18B20 1-Wire TO-92 com Cabos DuPont Conectores",
    "slug": "sensor-de-temperatura-digital-ds18b20-1-wire-to-92-com-cabos-dupont-conectores",
    "description": "Comunicação 1-Wire em barramento único com resolução programável de 9 a 12 bits e precisão de ±0.5°C. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1440,
    "stock": 35,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura DS18B20 À Prova D'Água com Cabo 1 Metro",
    "slug": "sensor-de-temperatura-ds18b20-a-prova-d-agua-com-cabo-1-metro",
    "description": "Tubo de aço inoxidável encapsulado à prova d'água de 6x50mm com cabo de silicone de 1m para líquidos.",
    "priceCents": 1890,
    "stock": 50,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura DS18B20 À Prova D'Água com Cabo 1 Metro (Kit com 3 Unidades)",
    "slug": "sensor-de-temperatura-ds18b20-a-prova-d-agua-com-cabo-1-metro-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Tubo de aço inoxidável encapsulado à prova d'água de 6x50mm com cabo de silicone de 1m para líquidos.",
    "priceCents": 5198,
    "stock": 25,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura DS18B20 À Prova D'Água com Cabo 1 Metro com Cabos DuPont Conectores",
    "slug": "sensor-de-temperatura-ds18b20-a-prova-d-agua-com-cabo-1-metro-com-cabos-dupont-conectores",
    "description": "Tubo de aço inoxidável encapsulado à prova d'água de 6x50mm com cabo de silicone de 1m para líquidos. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2340,
    "stock": 35,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura DS18B20 À Prova D'Água com Cabo 3 Metros",
    "slug": "sensor-de-temperatura-ds18b20-a-prova-d-agua-com-cabo-3-metros",
    "description": "Sonda de temperatura submersível industrial com cabo estendido de 3 metros e blindagem EMI.",
    "priceCents": 2890,
    "stock": 50,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura DS18B20 À Prova D'Água com Cabo 3 Metros (Kit com 3 Unidades)",
    "slug": "sensor-de-temperatura-ds18b20-a-prova-d-agua-com-cabo-3-metros-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sonda de temperatura submersível industrial com cabo estendido de 3 metros e blindagem EMI.",
    "priceCents": 7948,
    "stock": 25,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura DS18B20 À Prova D'Água com Cabo 3 Metros com Cabos DuPont Conectores",
    "slug": "sensor-de-temperatura-ds18b20-a-prova-d-agua-com-cabo-3-metros-com-cabos-dupont-conectores",
    "description": "Sonda de temperatura submersível industrial com cabo estendido de 3 metros e blindagem EMI. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3340,
    "stock": 35,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura Analógico de Alta Precisão LM35DZ",
    "slug": "sensor-de-temperatura-analogico-de-alta-precisao-lm35dz",
    "description": "Saída de tensão linear diretamente proporcional à temperatura em graus Celsius (10mV por °C).",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura Analógico de Alta Precisão LM35DZ (Kit com 3 Unidades)",
    "slug": "sensor-de-temperatura-analogico-de-alta-precisao-lm35dz-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Saída de tensão linear diretamente proporcional à temperatura em graus Celsius (10mV por °C).",
    "priceCents": 2448,
    "stock": 25,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Temperatura Analógico de Alta Precisão LM35DZ com Cabos DuPont Conectores",
    "slug": "sensor-de-temperatura-analogico-de-alta-precisao-lm35dz-com-cabos-dupont-conectores",
    "description": "Saída de tensão linear diretamente proporcional à temperatura em graus Celsius (10mV por °C). Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1340,
    "stock": 35,
    "imageUrl": "/images/dht22.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Pressão Barométrica e Altitude BMP280 I2C / SPI",
    "slug": "modulo-sensor-de-pressao-barometrica-e-altitude-bmp280-i2c-spi",
    "description": "Sensor piezo-resistivo barométrico de altíssima precisão com interface I2C e SPI selecionável.",
    "priceCents": 1590,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Pressão Barométrica e Altitude BMP280 I2C / SPI (Kit com 3 Unidades)",
    "slug": "modulo-sensor-de-pressao-barometrica-e-altitude-bmp280-i2c-spi-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sensor piezo-resistivo barométrico de altíssima precisão com interface I2C e SPI selecionável.",
    "priceCents": 4373,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Pressão Barométrica e Altitude BMP280 I2C / SPI com Cabos DuPont Conectores",
    "slug": "modulo-sensor-de-pressao-barometrica-e-altitude-bmp280-i2c-spi-com-cabos-dupont-conectores",
    "description": "Sensor piezo-resistivo barométrico de altíssima precisão com interface I2C e SPI selecionável. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2040,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor Ambiental BME280 Temperatura, Umidade e Pressão 3.3V",
    "slug": "modulo-sensor-ambiental-bme280-temperatura-umidade-e-pressao-3-3v",
    "description": "Sensor três-em-um para estações meteorológicas com leitura combinada via protocolo I2C e SPI.",
    "priceCents": 3490,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor Ambiental BME280 Temperatura, Umidade e Pressão 3.3V (Kit com 3 Unidades)",
    "slug": "modulo-sensor-ambiental-bme280-temperatura-umidade-e-pressao-3-3v-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sensor três-em-um para estações meteorológicas com leitura combinada via protocolo I2C e SPI.",
    "priceCents": 9598,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor Ambiental BME280 Temperatura, Umidade e Pressão 3.3V com Cabos DuPont Conectores",
    "slug": "modulo-sensor-ambiental-bme280-temperatura-umidade-e-pressao-3-3v-com-cabos-dupont-conectores",
    "description": "Sensor três-em-um para estações meteorológicas com leitura combinada via protocolo I2C e SPI. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3940,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Laser ToF Time-of-Flight VL53L0X I2C",
    "slug": "sensor-de-distancia-laser-tof-time-of-flight-vl53l0x-i2c",
    "description": "Medição de distância milimétrica por pulso laser infravermelho VCSEL de 940nm até 2 metros.",
    "priceCents": 2990,
    "stock": 50,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Laser ToF Time-of-Flight VL53L0X I2C (Kit com 3 Unidades)",
    "slug": "sensor-de-distancia-laser-tof-time-of-flight-vl53l0x-i2c-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Medição de distância milimétrica por pulso laser infravermelho VCSEL de 940nm até 2 metros.",
    "priceCents": 8223,
    "stock": 25,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Laser ToF Time-of-Flight VL53L0X I2C com Cabos DuPont Conectores",
    "slug": "sensor-de-distancia-laser-tof-time-of-flight-vl53l0x-i2c-com-cabos-dupont-conectores",
    "description": "Medição de distância milimétrica por pulso laser infravermelho VCSEL de 940nm até 2 metros. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3440,
    "stock": 35,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Laser VL53L1X de Longo Alcance até 4 Metros",
    "slug": "sensor-de-distancia-laser-vl53l1x-de-longo-alcance-ate-4-metros",
    "description": "Sensor óptico de tempo de voo com matriz SPAD receptora e alcance estendido para robótica móvel.",
    "priceCents": 4290,
    "stock": 50,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Laser VL53L1X de Longo Alcance até 4 Metros (Kit com 3 Unidades)",
    "slug": "sensor-de-distancia-laser-vl53l1x-de-longo-alcance-ate-4-metros-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sensor óptico de tempo de voo com matriz SPAD receptora e alcance estendido para robótica móvel.",
    "priceCents": 11798,
    "stock": 25,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Distância Laser VL53L1X de Longo Alcance até 4 Metros com Cabos DuPont Conectores",
    "slug": "sensor-de-distancia-laser-vl53l1x-de-longo-alcance-ate-4-metros-com-cabos-dupont-conectores",
    "description": "Sensor óptico de tempo de voo com matriz SPAD receptora e alcance estendido para robótica móvel. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 4740,
    "stock": 35,
    "imageUrl": "/images/hc-sr04.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Presença Mini PIR AM312 Digital",
    "slug": "sensor-de-presenca-mini-pir-am312-digital",
    "description": "Sensor piroelétrico em miniatura com lente de Fresnel embutida e baixíssimo consumo em repouso.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Presença Mini PIR AM312 Digital (Kit com 3 Unidades)",
    "slug": "sensor-de-presenca-mini-pir-am312-digital-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sensor piroelétrico em miniatura com lente de Fresnel embutida e baixíssimo consumo em repouso.",
    "priceCents": 2723,
    "stock": 25,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Presença Mini PIR AM312 Digital com Cabos DuPont Conectores",
    "slug": "sensor-de-presenca-mini-pir-am312-digital-com-cabos-dupont-conectores",
    "description": "Sensor piroelétrico em miniatura com lente de Fresnel embutida e baixíssimo consumo em repouso. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1440,
    "stock": 35,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor Radar Doppler Micro-ondas RCWL-0516 Detecção por Paredes",
    "slug": "sensor-radar-doppler-micro-ondas-rcwl-0516-deteccao-por-paredes",
    "description": "Detecção de movimento por rádiofrequência capaz de identificar pessoas através de plásticos e vidros.",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor Radar Doppler Micro-ondas RCWL-0516 Detecção por Paredes (Kit com 3 Unidades)",
    "slug": "sensor-radar-doppler-micro-ondas-rcwl-0516-deteccao-por-paredes-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Detecção de movimento por rádiofrequência capaz de identificar pessoas através de plásticos e vidros.",
    "priceCents": 2448,
    "stock": 25,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor Radar Doppler Micro-ondas RCWL-0516 Detecção por Paredes com Cabos DuPont Conectores",
    "slug": "sensor-radar-doppler-micro-ondas-rcwl-0516-deteccao-por-paredes-com-cabos-dupont-conectores",
    "description": "Detecção de movimento por rádiofrequência capaz de identificar pessoas através de plásticos e vidros. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1340,
    "stock": 35,
    "imageUrl": "/images/pir.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Gás Inflamável e Fumaça MQ-2 para Alarme de Incêndio",
    "slug": "sensor-de-gas-inflamavel-e-fumaca-mq-2-para-alarme-de-incendio",
    "description": "Sensível a GLP, propano, metano, hidrogênio e fumaça com saída analógica e comparador digital LM393.",
    "priceCents": 1490,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Gás Inflamável e Fumaça MQ-2 para Alarme de Incêndio (Kit com 3 Unidades)",
    "slug": "sensor-de-gas-inflamavel-e-fumaca-mq-2-para-alarme-de-incendio-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sensível a GLP, propano, metano, hidrogênio e fumaça com saída analógica e comparador digital LM393.",
    "priceCents": 4098,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Gás Inflamável e Fumaça MQ-2 para Alarme de Incêndio com Cabos DuPont Conectores",
    "slug": "sensor-de-gas-inflamavel-e-fumaca-mq-2-para-alarme-de-incendio-com-cabos-dupont-conectores",
    "description": "Sensível a GLP, propano, metano, hidrogênio e fumaça com saída analógica e comparador digital LM393. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1940,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Álcool e Etanol MQ-3 para Bafômetro",
    "slug": "sensor-de-alcool-e-etanol-mq-3-para-bafometro",
    "description": "Detecção de vapores de álcool no ar com alta sensibilidade e tempo de resposta rápido.",
    "priceCents": 1690,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Álcool e Etanol MQ-3 para Bafômetro (Kit com 3 Unidades)",
    "slug": "sensor-de-alcool-e-etanol-mq-3-para-bafometro-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Detecção de vapores de álcool no ar com alta sensibilidade e tempo de resposta rápido.",
    "priceCents": 4648,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Álcool e Etanol MQ-3 para Bafômetro com Cabos DuPont Conectores",
    "slug": "sensor-de-alcool-e-etanol-mq-3-para-bafometro-com-cabos-dupont-conectores",
    "description": "Detecção de vapores de álcool no ar com alta sensibilidade e tempo de resposta rápido. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2140,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Gás Metano e Gás Natural MQ-4",
    "slug": "sensor-de-gas-metano-e-gas-natural-mq-4",
    "description": "Elemento de óxido de estanho SnO2 calibrado para detecção confiável de vazamentos de gás natural.",
    "priceCents": 1590,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Gás Metano e Gás Natural MQ-4 (Kit com 3 Unidades)",
    "slug": "sensor-de-gas-metano-e-gas-natural-mq-4-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Elemento de óxido de estanho SnO2 calibrado para detecção confiável de vazamentos de gás natural.",
    "priceCents": 4373,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Gás Metano e Gás Natural MQ-4 com Cabos DuPont Conectores",
    "slug": "sensor-de-gas-metano-e-gas-natural-mq-4-com-cabos-dupont-conectores",
    "description": "Elemento de óxido de estanho SnO2 calibrado para detecção confiável de vazamentos de gás natural. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2040,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Monóxido de Carbono CO MQ-7",
    "slug": "sensor-de-monoxido-de-carbono-co-mq-7",
    "description": "Ciclo de aquecimento em alta e baixa temperatura para monitoramento crítico de segurança ambiental.",
    "priceCents": 1790,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Monóxido de Carbono CO MQ-7 (Kit com 3 Unidades)",
    "slug": "sensor-de-monoxido-de-carbono-co-mq-7-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Ciclo de aquecimento em alta e baixa temperatura para monitoramento crítico de segurança ambiental.",
    "priceCents": 4923,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Monóxido de Carbono CO MQ-7 com Cabos DuPont Conectores",
    "slug": "sensor-de-monoxido-de-carbono-co-mq-7-com-cabos-dupont-conectores",
    "description": "Ciclo de aquecimento em alta e baixa temperatura para monitoramento crítico de segurança ambiental. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2240,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Qualidade do Ar e Poluição MQ-135",
    "slug": "sensor-de-qualidade-do-ar-e-poluicao-mq-135",
    "description": "Mede concentrações de amônia NH3, benzeno, fumaça e gases voláteis nocivos ao ar atmosférico.",
    "priceCents": 1690,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Qualidade do Ar e Poluição MQ-135 (Kit com 3 Unidades)",
    "slug": "sensor-de-qualidade-do-ar-e-poluicao-mq-135-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Mede concentrações de amônia NH3, benzeno, fumaça e gases voláteis nocivos ao ar atmosférico.",
    "priceCents": 4648,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Qualidade do Ar e Poluição MQ-135 com Cabos DuPont Conectores",
    "slug": "sensor-de-qualidade-do-ar-e-poluicao-mq-135-com-cabos-dupont-conectores",
    "description": "Mede concentrações de amônia NH3, benzeno, fumaça e gases voláteis nocivos ao ar atmosférico. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2140,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Luz Luminosidade Digital BH1750FVI I2C Luxímetro",
    "slug": "sensor-de-luz-luminosidade-digital-bh1750fvi-i2c-luximetro",
    "description": "Fotodiodo integrado com conversor ADC de 16 bits medindo iluminância de 1 a 65535 lux sem calibração manual.",
    "priceCents": 1390,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Luz Luminosidade Digital BH1750FVI I2C Luxímetro (Kit com 3 Unidades)",
    "slug": "sensor-de-luz-luminosidade-digital-bh1750fvi-i2c-luximetro-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Fotodiodo integrado com conversor ADC de 16 bits medindo iluminância de 1 a 65535 lux sem calibração manual.",
    "priceCents": 3823,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Luz Luminosidade Digital BH1750FVI I2C Luxímetro com Cabos DuPont Conectores",
    "slug": "sensor-de-luz-luminosidade-digital-bh1750fvi-i2c-luximetro-com-cabos-dupont-conectores",
    "description": "Fotodiodo integrado com conversor ADC de 16 bits medindo iluminância de 1 a 65535 lux sem calibração manual. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1840,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Cor RGB TCS3200 com 4 LEDs Brancos",
    "slug": "modulo-sensor-de-cor-rgb-tcs3200-com-4-leds-brancos",
    "description": "Matriz de fotodiodos com filtros para vermelho, verde, azul e sem filtro com saída em onda quadrada.",
    "priceCents": 2390,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Cor RGB TCS3200 com 4 LEDs Brancos (Kit com 3 Unidades)",
    "slug": "modulo-sensor-de-cor-rgb-tcs3200-com-4-leds-brancos-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Matriz de fotodiodos com filtros para vermelho, verde, azul e sem filtro com saída em onda quadrada.",
    "priceCents": 6573,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Cor RGB TCS3200 com 4 LEDs Brancos com Cabos DuPont Conectores",
    "slug": "modulo-sensor-de-cor-rgb-tcs3200-com-4-leds-brancos-com-cabos-dupont-conectores",
    "description": "Matriz de fotodiodos com filtros para vermelho, verde, azul e sem filtro com saída em onda quadrada. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2840,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Cor TCS34725 com Filtro IR e LED I2C",
    "slug": "modulo-sensor-de-cor-tcs34725-com-filtro-ir-e-led-i2c",
    "description": "Leitura de cor de nível profissional com faixa dinâmica de 3.800.000:1 e bloqueio de luz infravermelha.",
    "priceCents": 3190,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Cor TCS34725 com Filtro IR e LED I2C (Kit com 3 Unidades)",
    "slug": "modulo-sensor-de-cor-tcs34725-com-filtro-ir-e-led-i2c-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Leitura de cor de nível profissional com faixa dinâmica de 3.800.000:1 e bloqueio de luz infravermelha.",
    "priceCents": 8773,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Cor TCS34725 com Filtro IR e LED I2C com Cabos DuPont Conectores",
    "slug": "modulo-sensor-de-cor-tcs34725-com-filtro-ir-e-led-i2c-com-cabos-dupont-conectores",
    "description": "Leitura de cor de nível profissional com faixa dinâmica de 3.800.000:1 e bloqueio de luz infravermelha. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3640,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Linha Seguidor de Linha TCRT5000 Infravermelho",
    "slug": "sensor-de-linha-seguidor-de-linha-tcrt5000-infravermelho",
    "description": "Fototransistor reflexivo infravermelho com ajuste de sensibilidade por trimpot para robôs seguidores de linha.",
    "priceCents": 690,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Linha Seguidor de Linha TCRT5000 Infravermelho (Kit com 3 Unidades)",
    "slug": "sensor-de-linha-seguidor-de-linha-tcrt5000-infravermelho-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Fototransistor reflexivo infravermelho com ajuste de sensibilidade por trimpot para robôs seguidores de linha.",
    "priceCents": 1898,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Linha Seguidor de Linha TCRT5000 Infravermelho com Cabos DuPont Conectores",
    "slug": "sensor-de-linha-seguidor-de-linha-tcrt5000-infravermelho-com-cabos-dupont-conectores",
    "description": "Fototransistor reflexivo infravermelho com ajuste de sensibilidade por trimpot para robôs seguidores de linha. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1140,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Barra com 5 Sensores Seguidor de Linha TCRT5000 e Switch Fim de Curso",
    "slug": "barra-com-5-sensores-seguidor-de-linha-tcrt5000-e-switch-fim-de-curso",
    "description": "Conjunto integrado de 5 canais ópticos infravermelhos e detecção frontal de colisão para robôs de corrida.",
    "priceCents": 2590,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Barra com 5 Sensores Seguidor de Linha TCRT5000 e Switch Fim de Curso (Kit com 3 Unidades)",
    "slug": "barra-com-5-sensores-seguidor-de-linha-tcrt5000-e-switch-fim-de-curso-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Conjunto integrado de 5 canais ópticos infravermelhos e detecção frontal de colisão para robôs de corrida.",
    "priceCents": 7123,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Barra com 5 Sensores Seguidor de Linha TCRT5000 e Switch Fim de Curso com Cabos DuPont Conectores",
    "slug": "barra-com-5-sensores-seguidor-de-linha-tcrt5000-e-switch-fim-de-curso-com-cabos-dupont-conectores",
    "description": "Conjunto integrado de 5 canais ópticos infravermelhos e detecção frontal de colisão para robôs de corrida. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3040,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Corrente Não Invasivo SCT-013-000 100A AC",
    "slug": "sensor-de-corrente-nao-invasivo-sct-013-000-100a-ac",
    "description": "Transformador de corrente alicate bipartido para monitoramento de consumo residencial e industrial sem corte de fios.",
    "priceCents": 3490,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Corrente Não Invasivo SCT-013-000 100A AC (Kit com 3 Unidades)",
    "slug": "sensor-de-corrente-nao-invasivo-sct-013-000-100a-ac-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Transformador de corrente alicate bipartido para monitoramento de consumo residencial e industrial sem corte de fios.",
    "priceCents": 9598,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Corrente Não Invasivo SCT-013-000 100A AC com Cabos DuPont Conectores",
    "slug": "sensor-de-corrente-nao-invasivo-sct-013-000-100a-ac-com-cabos-dupont-conectores",
    "description": "Transformador de corrente alicate bipartido para monitoramento de consumo residencial e industrial sem corte de fios. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3940,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Corrente Não Invasivo SCT-013-030 30A / 1V",
    "slug": "sensor-de-corrente-nao-invasivo-sct-013-030-30a-1v",
    "description": "Modelo com resistor de carga interno calibrado com saída de 1V RMS na corrente nominal.",
    "priceCents": 3290,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Corrente Não Invasivo SCT-013-030 30A / 1V (Kit com 3 Unidades)",
    "slug": "sensor-de-corrente-nao-invasivo-sct-013-030-30a-1v-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Modelo com resistor de carga interno calibrado com saída de 1V RMS na corrente nominal.",
    "priceCents": 9048,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Corrente Não Invasivo SCT-013-030 30A / 1V com Cabos DuPont Conectores",
    "slug": "sensor-de-corrente-nao-invasivo-sct-013-030-30a-1v-com-cabos-dupont-conectores",
    "description": "Modelo com resistor de carga interno calibrado com saída de 1V RMS na corrente nominal. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3740,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Tensão e Corrente Bidirecional I2C INA219",
    "slug": "modulo-sensor-de-tensao-e-corrente-bidirecional-i2c-ina219",
    "description": "Mede até 26VDC e ±3.2A com resolução de 12 bits e resistor de shunt de 0.1 ohm de precisão.",
    "priceCents": 1790,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Tensão e Corrente Bidirecional I2C INA219 (Kit com 3 Unidades)",
    "slug": "modulo-sensor-de-tensao-e-corrente-bidirecional-i2c-ina219-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Mede até 26VDC e ±3.2A com resolução de 12 bits e resistor de shunt de 0.1 ohm de precisão.",
    "priceCents": 4923,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Tensão e Corrente Bidirecional I2C INA219 com Cabos DuPont Conectores",
    "slug": "modulo-sensor-de-tensao-e-corrente-bidirecional-i2c-ina219-com-cabos-dupont-conectores",
    "description": "Mede até 26VDC e ±3.2A com resolução de 12 bits e resistor de shunt de 0.1 ohm de precisão. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2240,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Efeito Hall Magnético 3144",
    "slug": "modulo-sensor-de-efeito-hall-magnetico-3144",
    "description": "Detecta presença de campos magnéticos permanentes e eletroímãs para contagem de rotação RPM.",
    "priceCents": 650,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Efeito Hall Magnético 3144 (Kit com 3 Unidades)",
    "slug": "modulo-sensor-de-efeito-hall-magnetico-3144-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Detecta presença de campos magnéticos permanentes e eletroímãs para contagem de rotação RPM.",
    "priceCents": 1788,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Efeito Hall Magnético 3144 com Cabos DuPont Conectores",
    "slug": "modulo-sensor-de-efeito-hall-magnetico-3144-com-cabos-dupont-conectores",
    "description": "Detecta presença de campos magnéticos permanentes e eletroímãs para contagem de rotação RPM. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1100,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Umidade do Solo Capacitivo Anticorrosão v1.2",
    "slug": "sensor-de-umidade-do-solo-capacitivo-anticorrosao-v1-2",
    "description": "Eletrodos protegidos contra oxidação eletrolítica galvânica, garantindo vida útil contínua em vasos e hortas.",
    "priceCents": 1190,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Umidade do Solo Capacitivo Anticorrosão v1.2 (Kit com 3 Unidades)",
    "slug": "sensor-de-umidade-do-solo-capacitivo-anticorrosao-v1-2-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Eletrodos protegidos contra oxidação eletrolítica galvânica, garantindo vida útil contínua em vasos e hortas.",
    "priceCents": 3273,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Umidade do Solo Capacitivo Anticorrosão v1.2 com Cabos DuPont Conectores",
    "slug": "sensor-de-umidade-do-solo-capacitivo-anticorrosao-v1-2-com-cabos-dupont-conectores",
    "description": "Eletrodos protegidos contra oxidação eletrolítica galvânica, garantindo vida útil contínua em vasos e hortas. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1640,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Chuva e Gotas de Água com Placa Sensora Niquelada",
    "slug": "sensor-de-chuva-e-gotas-de-agua-com-placa-sensora-niquelada",
    "description": "Superfície de captação de precipitação em zigue-zague com comparador de histerese LM393.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Chuva e Gotas de Água com Placa Sensora Niquelada (Kit com 3 Unidades)",
    "slug": "sensor-de-chuva-e-gotas-de-agua-com-placa-sensora-niquelada-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Superfície de captação de precipitação em zigue-zague com comparador de histerese LM393.",
    "priceCents": 2723,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Chuva e Gotas de Água com Placa Sensora Niquelada com Cabos DuPont Conectores",
    "slug": "sensor-de-chuva-e-gotas-de-agua-com-placa-sensora-niquelada-com-cabos-dupont-conectores",
    "description": "Superfície de captação de precipitação em zigue-zague com comparador de histerese LM393. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1440,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Nível de Água e Chuva Analógico 40mm",
    "slug": "sensor-de-nivel-de-agua-e-chuva-analogico-40mm",
    "description": "Linhas condutoras paralelas que variam a resistência analógica proporcionalmente ao nível de submersão.",
    "priceCents": 790,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Nível de Água e Chuva Analógico 40mm (Kit com 3 Unidades)",
    "slug": "sensor-de-nivel-de-agua-e-chuva-analogico-40mm-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Linhas condutoras paralelas que variam a resistência analógica proporcionalmente ao nível de submersão.",
    "priceCents": 2173,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Nível de Água e Chuva Analógico 40mm com Cabos DuPont Conectores",
    "slug": "sensor-de-nivel-de-agua-e-chuva-analogico-40mm-com-cabos-dupont-conectores",
    "description": "Linhas condutoras paralelas que variam a resistência analógica proporcionalmente ao nível de submersão. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1240,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Fluxo de Água 1/2 Polegada YF-S201 Efeito Hall",
    "slug": "sensor-de-fluxo-de-agua-1-2-polegada-yf-s201-efeito-hall",
    "description": "Rotor de palhetas magnéticas gerando pulsos proporcionais à vazão de líquido de 1 a 30 litros por minuto.",
    "priceCents": 2490,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Fluxo de Água 1/2 Polegada YF-S201 Efeito Hall (Kit com 3 Unidades)",
    "slug": "sensor-de-fluxo-de-agua-1-2-polegada-yf-s201-efeito-hall-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Rotor de palhetas magnéticas gerando pulsos proporcionais à vazão de líquido de 1 a 30 litros por minuto.",
    "priceCents": 6848,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Fluxo de Água 1/2 Polegada YF-S201 Efeito Hall com Cabos DuPont Conectores",
    "slug": "sensor-de-fluxo-de-agua-1-2-polegada-yf-s201-efeito-hall-com-cabos-dupont-conectores",
    "description": "Rotor de palhetas magnéticas gerando pulsos proporcionais à vazão de líquido de 1 a 30 litros por minuto. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 2940,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor Oximetria e Frequência Cardíaca MAX30102 I2C",
    "slug": "modulo-sensor-oximetria-e-frequencia-cardiaca-max30102-i2c",
    "description": "LEDs vermelho e infravermelho de alta intensidade com fotodetector para monitoramento de saúde vestível.",
    "priceCents": 2990,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor Oximetria e Frequência Cardíaca MAX30102 I2C (Kit com 3 Unidades)",
    "slug": "modulo-sensor-oximetria-e-frequencia-cardiaca-max30102-i2c-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: LEDs vermelho e infravermelho de alta intensidade com fotodetector para monitoramento de saúde vestível.",
    "priceCents": 8223,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor Oximetria e Frequência Cardíaca MAX30102 I2C com Cabos DuPont Conectores",
    "slug": "modulo-sensor-oximetria-e-frequencia-cardiaca-max30102-i2c-com-cabos-dupont-conectores",
    "description": "LEDs vermelho e infravermelho de alta intensidade com fotodetector para monitoramento de saúde vestível. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3440,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 5kg com Módulo Conversor HX711 24-bit",
    "slug": "celula-de-carga-de-aluminio-5kg-com-modulo-conversor-hx711-24-bit",
    "description": "Ponte de Wheatstone completa com amplificador analógico de instrumentação de 24 bits para balanças.",
    "priceCents": 2790,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 5kg com Módulo Conversor HX711 24-bit (Kit com 3 Unidades)",
    "slug": "celula-de-carga-de-aluminio-5kg-com-modulo-conversor-hx711-24-bit-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Ponte de Wheatstone completa com amplificador analógico de instrumentação de 24 bits para balanças.",
    "priceCents": 7673,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 5kg com Módulo Conversor HX711 24-bit com Cabos DuPont Conectores",
    "slug": "celula-de-carga-de-aluminio-5kg-com-modulo-conversor-hx711-24-bit-com-cabos-dupont-conectores",
    "description": "Ponte de Wheatstone completa com amplificador analógico de instrumentação de 24 bits para balanças. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3240,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 10kg com Módulo Conversor HX711 24-bit",
    "slug": "celula-de-carga-de-aluminio-10kg-com-modulo-conversor-hx711-24-bit",
    "description": "Célula de carga de tração e compressão para bancadas de teste mecânico de até 10 kgf.",
    "priceCents": 2990,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 10kg com Módulo Conversor HX711 24-bit (Kit com 3 Unidades)",
    "slug": "celula-de-carga-de-aluminio-10kg-com-modulo-conversor-hx711-24-bit-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Célula de carga de tração e compressão para bancadas de teste mecânico de até 10 kgf.",
    "priceCents": 8223,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 10kg com Módulo Conversor HX711 24-bit com Cabos DuPont Conectores",
    "slug": "celula-de-carga-de-aluminio-10kg-com-modulo-conversor-hx711-24-bit-com-cabos-dupont-conectores",
    "description": "Célula de carga de tração e compressão para bancadas de teste mecânico de até 10 kgf. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3440,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 50kg com Módulo Conversor HX711 24-bit",
    "slug": "celula-de-carga-de-aluminio-50kg-com-modulo-conversor-hx711-24-bit",
    "description": "Sensor resistivo robusto de alta capacidade para pesagem industrial e automação de silos.",
    "priceCents": 3490,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 50kg com Módulo Conversor HX711 24-bit (Kit com 3 Unidades)",
    "slug": "celula-de-carga-de-aluminio-50kg-com-modulo-conversor-hx711-24-bit-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Sensor resistivo robusto de alta capacidade para pesagem industrial e automação de silos.",
    "priceCents": 9598,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Célula de Carga de Alumínio 50kg com Módulo Conversor HX711 24-bit com Cabos DuPont Conectores",
    "slug": "celula-de-carga-de-aluminio-50kg-com-modulo-conversor-hx711-24-bit-com-cabos-dupont-conectores",
    "description": "Sensor resistivo robusto de alta capacidade para pesagem industrial e automação de silos. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 3940,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Som e Ruído Microfone com Saída Analógica e Digital",
    "slug": "modulo-sensor-de-som-e-ruido-microfone-com-saida-analogica-e-digital",
    "description": "Cápsula de eletreto com pré-amplificador de ganho ajustável para detecção de palmas e ruído ambiente.",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Som e Ruído Microfone com Saída Analógica e Digital (Kit com 3 Unidades)",
    "slug": "modulo-sensor-de-som-e-ruido-microfone-com-saida-analogica-e-digital-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Cápsula de eletreto com pré-amplificador de ganho ajustável para detecção de palmas e ruído ambiente.",
    "priceCents": 2448,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Módulo Sensor de Som e Ruído Microfone com Saída Analógica e Digital com Cabos DuPont Conectores",
    "slug": "modulo-sensor-de-som-e-ruido-microfone-com-saida-analogica-e-digital-com-cabos-dupont-conectores",
    "description": "Cápsula de eletreto com pré-amplificador de ganho ajustável para detecção de palmas e ruído ambiente. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1340,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Obstáculo Reflexivo Infravermelho 2cm a 30cm",
    "slug": "sensor-de-obstaculo-reflexivo-infravermelho-2cm-a-30cm",
    "description": "Emissor e receptor IR com potenciômetro de calibração de alcance para robôs de desvio de obstáculos.",
    "priceCents": 790,
    "stock": 50,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Obstáculo Reflexivo Infravermelho 2cm a 30cm (Kit com 3 Unidades)",
    "slug": "sensor-de-obstaculo-reflexivo-infravermelho-2cm-a-30cm-kit-com-3-unidades",
    "description": "Pacote promocional com 3 unidades: Emissor e receptor IR com potenciômetro de calibração de alcance para robôs de desvio de obstáculos.",
    "priceCents": 2173,
    "stock": 25,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Sensor de Obstáculo Reflexivo Infravermelho 2cm a 30cm com Cabos DuPont Conectores",
    "slug": "sensor-de-obstaculo-reflexivo-infravermelho-2cm-a-30cm-com-cabos-dupont-conectores",
    "description": "Emissor e receptor IR com potenciômetro de calibração de alcance para robôs de desvio de obstáculos. Acompanha chicote de cabos flexíveis de engate rápido com 20cm.",
    "priceCents": 1240,
    "stock": 35,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Display OLED 0.96 Polegadas 128x64 I2C Branco SSD1306",
    "slug": "display-oled-0-96-polegadas-128x64-i2c-branco-ssd1306",
    "description": "Tela de emissão luminosa própria com contraste infinito e leitura nítida em ambientes ensolarados.",
    "priceCents": 2690,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.96 Polegadas 128x64 I2C Branco SSD1306 (Versão com Bornes de Conexão Rápida)",
    "slug": "display-oled-0-96-polegadas-128x64-i2c-branco-ssd1306-versao-com-bornes-de-conexao-rapida",
    "description": "Tela de emissão luminosa própria com contraste infinito e leitura nítida em ambientes ensolarados. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3080,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.96 Polegadas 128x64 I2C Branco SSD1306 - Pacote com 2 Unidades",
    "slug": "display-oled-0-96-polegadas-128x64-i2c-branco-ssd1306-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Tela de emissão luminosa própria com contraste infinito e leitura nítida em ambientes ensolarados.",
    "priceCents": 4977,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.96 Polegadas 128x64 SPI 7 Pinos SSD1306",
    "slug": "display-oled-0-96-polegadas-128x64-spi-7-pinos-ssd1306",
    "description": "Interface serial SPI de 4 fios para atualizações rápidas de taxa de quadros e gráficos complexos.",
    "priceCents": 2890,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.96 Polegadas 128x64 SPI 7 Pinos SSD1306 (Versão com Bornes de Conexão Rápida)",
    "slug": "display-oled-0-96-polegadas-128x64-spi-7-pinos-ssd1306-versao-com-bornes-de-conexao-rapida",
    "description": "Interface serial SPI de 4 fios para atualizações rápidas de taxa de quadros e gráficos complexos. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3280,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.96 Polegadas 128x64 SPI 7 Pinos SSD1306 - Pacote com 2 Unidades",
    "slug": "display-oled-0-96-polegadas-128x64-spi-7-pinos-ssd1306-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Interface serial SPI de 4 fios para atualizações rápidas de taxa de quadros e gráficos complexos.",
    "priceCents": 5347,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 1.3 Polegadas 128x64 I2C SH1106 Azul",
    "slug": "display-oled-1-3-polegadas-128x64-i2c-sh1106-azul",
    "description": "Área de visualização ampliada de 1.3 polegadas com driver SH1106 e comunicação rápida I2C de 4 pinos.",
    "priceCents": 3990,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 1.3 Polegadas 128x64 I2C SH1106 Azul (Versão com Bornes de Conexão Rápida)",
    "slug": "display-oled-1-3-polegadas-128x64-i2c-sh1106-azul-versao-com-bornes-de-conexao-rapida",
    "description": "Área de visualização ampliada de 1.3 polegadas com driver SH1106 e comunicação rápida I2C de 4 pinos. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4380,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 1.3 Polegadas 128x64 I2C SH1106 Azul - Pacote com 2 Unidades",
    "slug": "display-oled-1-3-polegadas-128x64-i2c-sh1106-azul-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Área de visualização ampliada de 1.3 polegadas com driver SH1106 e comunicação rápida I2C de 4 pinos.",
    "priceCents": 7382,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.91 Polegadas 128x32 I2C Branco",
    "slug": "display-oled-0-91-polegadas-128x32-i2c-branco",
    "description": "Formato slim alongado de alta densidade para instrumentos compactos de bancada e smart wearables.",
    "priceCents": 2190,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.91 Polegadas 128x32 I2C Branco (Versão com Bornes de Conexão Rápida)",
    "slug": "display-oled-0-91-polegadas-128x32-i2c-branco-versao-com-bornes-de-conexao-rapida",
    "description": "Formato slim alongado de alta densidade para instrumentos compactos de bancada e smart wearables. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 2580,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display OLED 0.91 Polegadas 128x32 I2C Branco - Pacote com 2 Unidades",
    "slug": "display-oled-0-91-polegadas-128x32-i2c-branco-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Formato slim alongado de alta densidade para instrumentos compactos de bancada e smart wearables.",
    "priceCents": 4052,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 16x2 Backlight Verde com Adaptador I2C",
    "slug": "display-lcd-16x2-backlight-verde-com-adaptador-i2c",
    "description": "Fundo verde clássico e caracteres pretos de alto contraste com ajuste de brilho e trimpot de contraste.",
    "priceCents": 2790,
    "stock": 40,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 16x2 Backlight Verde com Adaptador I2C (Versão com Bornes de Conexão Rápida)",
    "slug": "display-lcd-16x2-backlight-verde-com-adaptador-i2c-versao-com-bornes-de-conexao-rapida",
    "description": "Fundo verde clássico e caracteres pretos de alto contraste com ajuste de brilho e trimpot de contraste. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3180,
    "stock": 25,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 16x2 Backlight Verde com Adaptador I2C - Pacote com 2 Unidades",
    "slug": "display-lcd-16x2-backlight-verde-com-adaptador-i2c-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Fundo verde clássico e caracteres pretos de alto contraste com ajuste de brilho e trimpot de contraste.",
    "priceCents": 5162,
    "stock": 20,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 20x4 Alfanumérico Backlight Azul com Módulo I2C",
    "slug": "display-lcd-20x4-alfanumerico-backlight-azul-com-modulo-i2c",
    "description": "4 linhas de 20 caracteres para centrais de controle, CLPs e painéis informativos de status de máquinas.",
    "priceCents": 4490,
    "stock": 40,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 20x4 Alfanumérico Backlight Azul com Módulo I2C (Versão com Bornes de Conexão Rápida)",
    "slug": "display-lcd-20x4-alfanumerico-backlight-azul-com-modulo-i2c-versao-com-bornes-de-conexao-rapida",
    "description": "4 linhas de 20 caracteres para centrais de controle, CLPs e painéis informativos de status de máquinas. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4880,
    "stock": 25,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 20x4 Alfanumérico Backlight Azul com Módulo I2C - Pacote com 2 Unidades",
    "slug": "display-lcd-20x4-alfanumerico-backlight-azul-com-modulo-i2c-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: 4 linhas de 20 caracteres para centrais de controle, CLPs e painéis informativos de status de máquinas.",
    "priceCents": 8307,
    "stock": 20,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 20x4 Alfanumérico Backlight Verde com Módulo I2C",
    "slug": "display-lcd-20x4-alfanumerico-backlight-verde-com-modulo-i2c",
    "description": "Display de 80 caracteres em fundo verde esmeralda com biblioteca pronta para microcontroladores.",
    "priceCents": 4490,
    "stock": 40,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 20x4 Alfanumérico Backlight Verde com Módulo I2C (Versão com Bornes de Conexão Rápida)",
    "slug": "display-lcd-20x4-alfanumerico-backlight-verde-com-modulo-i2c-versao-com-bornes-de-conexao-rapida",
    "description": "Display de 80 caracteres em fundo verde esmeralda com biblioteca pronta para microcontroladores. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4880,
    "stock": 25,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display LCD 20x4 Alfanumérico Backlight Verde com Módulo I2C - Pacote com 2 Unidades",
    "slug": "display-lcd-20x4-alfanumerico-backlight-verde-com-modulo-i2c-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Display de 80 caracteres em fundo verde esmeralda com biblioteca pronta para microcontroladores.",
    "priceCents": 8307,
    "stock": 20,
    "imageUrl": "/images/lcd1602.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 1.8 Polegadas 128x160 SPI ST7735 Colorido",
    "slug": "display-tft-1-8-polegadas-128x160-spi-st7735-colorido",
    "description": "Tela de cristal líquido colorida RGB com slot para cartão SD para exibição de imagens em tempo real.",
    "priceCents": 3690,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 1.8 Polegadas 128x160 SPI ST7735 Colorido (Versão com Bornes de Conexão Rápida)",
    "slug": "display-tft-1-8-polegadas-128x160-spi-st7735-colorido-versao-com-bornes-de-conexao-rapida",
    "description": "Tela de cristal líquido colorida RGB com slot para cartão SD para exibição de imagens em tempo real. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4080,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 1.8 Polegadas 128x160 SPI ST7735 Colorido - Pacote com 2 Unidades",
    "slug": "display-tft-1-8-polegadas-128x160-spi-st7735-colorido-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Tela de cristal líquido colorida RGB com slot para cartão SD para exibição de imagens em tempo real.",
    "priceCents": 6827,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 2.4 Polegadas 240x320 SPI com Touch Screen ILI9341",
    "slug": "display-tft-2-4-polegadas-240x320-spi-com-touch-screen-ili9341",
    "description": "Painel touch resistivo com caneta Stylus inclusa e resolução de 320x240 pixels a 65k cores.",
    "priceCents": 6490,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 2.4 Polegadas 240x320 SPI com Touch Screen ILI9341 (Versão com Bornes de Conexão Rápida)",
    "slug": "display-tft-2-4-polegadas-240x320-spi-com-touch-screen-ili9341-versao-com-bornes-de-conexao-rapida",
    "description": "Painel touch resistivo com caneta Stylus inclusa e resolução de 320x240 pixels a 65k cores. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 6880,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 2.4 Polegadas 240x320 SPI com Touch Screen ILI9341 - Pacote com 2 Unidades",
    "slug": "display-tft-2-4-polegadas-240x320-spi-com-touch-screen-ili9341-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Painel touch resistivo com caneta Stylus inclusa e resolução de 320x240 pixels a 65k cores.",
    "priceCents": 12007,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 3.5 Polegadas 480x320 Shield Touch para Arduino Uno / Mega",
    "slug": "display-tft-3-5-polegadas-480x320-shield-touch-para-arduino-uno-mega",
    "description": "Encaixe direto sem necessidade de fios com controlador gráfico ILI9486 e slot para cartão SD.",
    "priceCents": 8990,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 3.5 Polegadas 480x320 Shield Touch para Arduino Uno / Mega (Versão com Bornes de Conexão Rápida)",
    "slug": "display-tft-3-5-polegadas-480x320-shield-touch-para-arduino-uno-mega-versao-com-bornes-de-conexao-rapida",
    "description": "Encaixe direto sem necessidade de fios com controlador gráfico ILI9486 e slot para cartão SD. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 9380,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Display TFT 3.5 Polegadas 480x320 Shield Touch para Arduino Uno / Mega - Pacote com 2 Unidades",
    "slug": "display-tft-3-5-polegadas-480x320-shield-touch-para-arduino-uno-mega-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Encaixe direto sem necessidade de fios com controlador gráfico ILI9486 e slot para cartão SD.",
    "priceCents": 16632,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Display 4 Dígitos 7 Segmentos TM1637 para Relógio e Cronômetro",
    "slug": "modulo-display-4-digitos-7-segmentos-tm1637-para-relogio-e-cronometro",
    "description": "Controlador integrado com pontos centrais de dois-pontos (dois pontos colon) e barramento de 2 fios.",
    "priceCents": 1190,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Display 4 Dígitos 7 Segmentos TM1637 para Relógio e Cronômetro (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-display-4-digitos-7-segmentos-tm1637-para-relogio-e-cronometro-versao-com-bornes-de-conexao-rapida",
    "description": "Controlador integrado com pontos centrais de dois-pontos (dois pontos colon) e barramento de 2 fios. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 1580,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Display 4 Dígitos 7 Segmentos TM1637 para Relógio e Cronômetro - Pacote com 2 Unidades",
    "slug": "modulo-display-4-digitos-7-segmentos-tm1637-para-relogio-e-cronometro-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Controlador integrado com pontos centrais de dois-pontos (dois pontos colon) e barramento de 2 fios.",
    "priceCents": 2202,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Display 8 Dígitos 7 Segmentos MAX7219 com Interface Serial SPI",
    "slug": "modulo-display-8-digitos-7-segmentos-max7219-com-interface-serial-spi",
    "description": "Controle de até 8 dígitos numéricos em cascata com apenas 3 pinos de dados do microcontrolador.",
    "priceCents": 1690,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Display 8 Dígitos 7 Segmentos MAX7219 com Interface Serial SPI (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-display-8-digitos-7-segmentos-max7219-com-interface-serial-spi-versao-com-bornes-de-conexao-rapida",
    "description": "Controle de até 8 dígitos numéricos em cascata com apenas 3 pinos de dados do microcontrolador. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 2080,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Display 8 Dígitos 7 Segmentos MAX7219 com Interface Serial SPI - Pacote com 2 Unidades",
    "slug": "modulo-display-8-digitos-7-segmentos-max7219-com-interface-serial-spi-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Controle de até 8 dígitos numéricos em cascata com apenas 3 pinos de dados do microcontrolador.",
    "priceCents": 3127,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Matriz de LED 8x8 com Driver MAX7219 Vermelho",
    "slug": "matriz-de-led-8x8-com-driver-max7219-vermelho",
    "description": "Matriz de 64 pontos luminosos empilhável lateralmente para letreiros e animações de caracteres.",
    "priceCents": 1490,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Matriz de LED 8x8 com Driver MAX7219 Vermelho (Versão com Bornes de Conexão Rápida)",
    "slug": "matriz-de-led-8x8-com-driver-max7219-vermelho-versao-com-bornes-de-conexao-rapida",
    "description": "Matriz de 64 pontos luminosos empilhável lateralmente para letreiros e animações de caracteres. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 1880,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Matriz de LED 8x8 com Driver MAX7219 Vermelho - Pacote com 2 Unidades",
    "slug": "matriz-de-led-8x8-com-driver-max7219-vermelho-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Matriz de 64 pontos luminosos empilhável lateralmente para letreiros e animações de caracteres.",
    "priceCents": 2757,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Matriz de LED 4 em 1 MAX7219 32x8 Vermelho",
    "slug": "matriz-de-led-4-em-1-max7219-32x8-vermelho",
    "description": "Painel horizontal contínuo com 4 matrizes 8x8 soldadas para mensagens de rolagem dinâmica de texto.",
    "priceCents": 3890,
    "stock": 40,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Matriz de LED 4 em 1 MAX7219 32x8 Vermelho (Versão com Bornes de Conexão Rápida)",
    "slug": "matriz-de-led-4-em-1-max7219-32x8-vermelho-versao-com-bornes-de-conexao-rapida",
    "description": "Painel horizontal contínuo com 4 matrizes 8x8 soldadas para mensagens de rolagem dinâmica de texto. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4280,
    "stock": 25,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Matriz de LED 4 em 1 MAX7219 32x8 Vermelho - Pacote com 2 Unidades",
    "slug": "matriz-de-led-4-em-1-max7219-32x8-vermelho-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Painel horizontal contínuo com 4 matrizes 8x8 soldadas para mensagens de rolagem dinâmica de texto.",
    "priceCents": 7197,
    "stock": 20,
    "imageUrl": "/images/oled.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Micro Servo Motor TowerPro MG90S Engrenagens Metálicas 180°",
    "slug": "micro-servo-motor-towerpro-mg90s-engrenagens-metalicas-180",
    "description": "Torque reforçado de 2.2 kg.cm com engrenagens em latão resistentes a impactos e quedas.",
    "priceCents": 2390,
    "stock": 40,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Micro Servo Motor TowerPro MG90S Engrenagens Metálicas 180° (Versão com Bornes de Conexão Rápida)",
    "slug": "micro-servo-motor-towerpro-mg90s-engrenagens-metalicas-180-versao-com-bornes-de-conexao-rapida",
    "description": "Torque reforçado de 2.2 kg.cm com engrenagens em latão resistentes a impactos e quedas. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 2780,
    "stock": 25,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Micro Servo Motor TowerPro MG90S Engrenagens Metálicas 180° - Pacote com 2 Unidades",
    "slug": "micro-servo-motor-towerpro-mg90s-engrenagens-metalicas-180-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Torque reforçado de 2.2 kg.cm com engrenagens em latão resistentes a impactos e quedas.",
    "priceCents": 4422,
    "stock": 20,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Servo Motor de Alto Torque TowerPro MG995 180 Graus 13kg",
    "slug": "servo-motor-de-alto-torque-towerpro-mg995-180-graus-13kg",
    "description": "Carcaça rígida e torque de 13 kg.cm a 6V para direção de aeromodelos, barcos e braços robóticos industriais.",
    "priceCents": 4290,
    "stock": 40,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Servo Motor de Alto Torque TowerPro MG995 180 Graus 13kg (Versão com Bornes de Conexão Rápida)",
    "slug": "servo-motor-de-alto-torque-towerpro-mg995-180-graus-13kg-versao-com-bornes-de-conexao-rapida",
    "description": "Carcaça rígida e torque de 13 kg.cm a 6V para direção de aeromodelos, barcos e braços robóticos industriais. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4680,
    "stock": 25,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Servo Motor de Alto Torque TowerPro MG995 180 Graus 13kg - Pacote com 2 Unidades",
    "slug": "servo-motor-de-alto-torque-towerpro-mg995-180-graus-13kg-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Carcaça rígida e torque de 13 kg.cm a 6V para direção de aeromodelos, barcos e braços robóticos industriais.",
    "priceCents": 7937,
    "stock": 20,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Servo Motor TowerPro MG996R Rotação Contínua 360 Graus",
    "slug": "servo-motor-towerpro-mg996r-rotacao-continua-360-graus",
    "description": "Controle de velocidade e rotação bidirecional contínua de 360° para tração de esteiras e rodas de robôs.",
    "priceCents": 4590,
    "stock": 40,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Servo Motor TowerPro MG996R Rotação Contínua 360 Graus (Versão com Bornes de Conexão Rápida)",
    "slug": "servo-motor-towerpro-mg996r-rotacao-continua-360-graus-versao-com-bornes-de-conexao-rapida",
    "description": "Controle de velocidade e rotação bidirecional contínua de 360° para tração de esteiras e rodas de robôs. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4980,
    "stock": 25,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Servo Motor TowerPro MG996R Rotação Contínua 360 Graus - Pacote com 2 Unidades",
    "slug": "servo-motor-towerpro-mg996r-rotacao-continua-360-graus-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Controle de velocidade e rotação bidirecional contínua de 360° para tração de esteiras e rodas de robôs.",
    "priceCents": 8492,
    "stock": 20,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Motor de Passo 28BYJ-48 5V com Módulo Driver ULN2003",
    "slug": "motor-de-passo-28byj-48-5v-com-modulo-driver-uln2003",
    "description": "Redução de 1/64 com passo preciso de 5.625 graus para posições angulares estáveis.",
    "priceCents": 1790,
    "stock": 40,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Motor de Passo 28BYJ-48 5V com Módulo Driver ULN2003 (Versão com Bornes de Conexão Rápida)",
    "slug": "motor-de-passo-28byj-48-5v-com-modulo-driver-uln2003-versao-com-bornes-de-conexao-rapida",
    "description": "Redução de 1/64 com passo preciso de 5.625 graus para posições angulares estáveis. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 2180,
    "stock": 25,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Motor de Passo 28BYJ-48 5V com Módulo Driver ULN2003 - Pacote com 2 Unidades",
    "slug": "motor-de-passo-28byj-48-5v-com-modulo-driver-uln2003-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Redução de 1/64 com passo preciso de 5.625 graus para posições angulares estáveis.",
    "priceCents": 3312,
    "stock": 20,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Motor de Passo NEMA 17 42x40mm 1.5A 42N.cm Bipolar 4 Fios",
    "slug": "motor-de-passo-nema-17-42x40mm-1-5a-42n-cm-bipolar-4-fios",
    "description": "Motor de precisão para eixos X, Y e Z de impressoras 3D, fresadoras CNC e sistemas de automação.",
    "priceCents": 7990,
    "stock": 40,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Motor de Passo NEMA 17 42x40mm 1.5A 42N.cm Bipolar 4 Fios (Versão com Bornes de Conexão Rápida)",
    "slug": "motor-de-passo-nema-17-42x40mm-1-5a-42n-cm-bipolar-4-fios-versao-com-bornes-de-conexao-rapida",
    "description": "Motor de precisão para eixos X, Y e Z de impressoras 3D, fresadoras CNC e sistemas de automação. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 8380,
    "stock": 25,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Motor de Passo NEMA 17 42x40mm 1.5A 42N.cm Bipolar 4 Fios - Pacote com 2 Unidades",
    "slug": "motor-de-passo-nema-17-42x40mm-1-5a-42n-cm-bipolar-4-fios-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Motor de precisão para eixos X, Y e Z de impressoras 3D, fresadoras CNC e sistemas de automação.",
    "priceCents": 14782,
    "stock": 20,
    "imageUrl": "/images/sg90.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver de Motor de Passo A4988 com Dissipador de Calor",
    "slug": "driver-de-motor-de-passo-a4988-com-dissipador-de-calor",
    "description": "Controle de micropasso até 1/16 com proteção contra sobrecorrente e corte térmico interno.",
    "priceCents": 1190,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver de Motor de Passo A4988 com Dissipador de Calor (Versão com Bornes de Conexão Rápida)",
    "slug": "driver-de-motor-de-passo-a4988-com-dissipador-de-calor-versao-com-bornes-de-conexao-rapida",
    "description": "Controle de micropasso até 1/16 com proteção contra sobrecorrente e corte térmico interno. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 1580,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver de Motor de Passo A4988 com Dissipador de Calor - Pacote com 2 Unidades",
    "slug": "driver-de-motor-de-passo-a4988-com-dissipador-de-calor-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Controle de micropasso até 1/16 com proteção contra sobrecorrente e corte térmico interno.",
    "priceCents": 2202,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver de Motor de Passo DRV8825 com Dissipador até 1/32 Micropassos",
    "slug": "driver-de-motor-de-passo-drv8825-com-dissipador-ate-1-32-micropassos",
    "description": "Suporta tensões de alimentação de até 45V e correntes contínuas de 1.5A por fase com regulação.",
    "priceCents": 1490,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver de Motor de Passo DRV8825 com Dissipador até 1/32 Micropassos (Versão com Bornes de Conexão Rápida)",
    "slug": "driver-de-motor-de-passo-drv8825-com-dissipador-ate-1-32-micropassos-versao-com-bornes-de-conexao-rapida",
    "description": "Suporta tensões de alimentação de até 45V e correntes contínuas de 1.5A por fase com regulação. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 1880,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver de Motor de Passo DRV8825 com Dissipador até 1/32 Micropassos - Pacote com 2 Unidades",
    "slug": "driver-de-motor-de-passo-drv8825-com-dissipador-ate-1-32-micropassos-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Suporta tensões de alimentação de até 45V e correntes contínuas de 1.5A por fase com regulação.",
    "priceCents": 2757,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver Silencioso TMC2208 UART para Impressora 3D",
    "slug": "driver-silencioso-tmc2208-uart-para-impressora-3d",
    "description": "Tecnologia StealthChop2 para movimento ultra silencioso sem zumbido magnético audível nos enrolamentos.",
    "priceCents": 3290,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver Silencioso TMC2208 UART para Impressora 3D (Versão com Bornes de Conexão Rápida)",
    "slug": "driver-silencioso-tmc2208-uart-para-impressora-3d-versao-com-bornes-de-conexao-rapida",
    "description": "Tecnologia StealthChop2 para movimento ultra silencioso sem zumbido magnético audível nos enrolamentos. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3680,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver Silencioso TMC2208 UART para Impressora 3D - Pacote com 2 Unidades",
    "slug": "driver-silencioso-tmc2208-uart-para-impressora-3d-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Tecnologia StealthChop2 para movimento ultra silencioso sem zumbido magnético audível nos enrolamentos.",
    "priceCents": 6087,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver Silencioso TMC2209 V1.3 Sensorless Homing",
    "slug": "driver-silencioso-tmc2209-v1-3-sensorless-homing",
    "description": "Detecção de parada sem chave fim de curso por StallGuard e corrente de até 2.0A RMS por bobina.",
    "priceCents": 4290,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver Silencioso TMC2209 V1.3 Sensorless Homing (Versão com Bornes de Conexão Rápida)",
    "slug": "driver-silencioso-tmc2209-v1-3-sensorless-homing-versao-com-bornes-de-conexao-rapida",
    "description": "Detecção de parada sem chave fim de curso por StallGuard e corrente de até 2.0A RMS por bobina. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 4680,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Driver Silencioso TMC2209 V1.3 Sensorless Homing - Pacote com 2 Unidades",
    "slug": "driver-silencioso-tmc2209-v1-3-sensorless-homing-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Detecção de parada sem chave fim de curso por StallGuard e corrente de até 2.0A RMS por bobina.",
    "priceCents": 7937,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Driver Ponte H L298N Dupla 2A para 2 Motores DC ou 1 Passo",
    "slug": "modulo-driver-ponte-h-l298n-dupla-2a-para-2-motores-dc-ou-1-passo",
    "description": "Dissipador de alumínio integrado com controle de sentido e velocidade PWM de até 35V 2A por canal.",
    "priceCents": 1990,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Driver Ponte H L298N Dupla 2A para 2 Motores DC ou 1 Passo (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-driver-ponte-h-l298n-dupla-2a-para-2-motores-dc-ou-1-passo-versao-com-bornes-de-conexao-rapida",
    "description": "Dissipador de alumínio integrado com controle de sentido e velocidade PWM de até 35V 2A por canal. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 2380,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Driver Ponte H L298N Dupla 2A para 2 Motores DC ou 1 Passo - Pacote com 2 Unidades",
    "slug": "modulo-driver-ponte-h-l298n-dupla-2a-para-2-motores-dc-ou-1-passo-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Dissipador de alumínio integrado com controle de sentido e velocidade PWM de até 35V 2A por canal.",
    "priceCents": 3682,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Mini Ponte H L9110S para 2 Motores DC",
    "slug": "modulo-mini-ponte-h-l9110s-para-2-motores-dc",
    "description": "Driver em miniatura para carrinhos e esteiras pequenas com alimentação de 2.5V a 12V e 800mA contínuo.",
    "priceCents": 890,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Mini Ponte H L9110S para 2 Motores DC (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-mini-ponte-h-l9110s-para-2-motores-dc-versao-com-bornes-de-conexao-rapida",
    "description": "Driver em miniatura para carrinhos e esteiras pequenas com alimentação de 2.5V a 12V e 800mA contínuo. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 1280,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Mini Ponte H L9110S para 2 Motores DC - Pacote com 2 Unidades",
    "slug": "modulo-mini-ponte-h-l9110s-para-2-motores-dc-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Driver em miniatura para carrinhos e esteiras pequenas com alimentação de 2.5V a 12V e 800mA contínuo.",
    "priceCents": 1647,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 2 Canais com Isolamento Optoacoplado",
    "slug": "modulo-rele-5v-de-2-canais-com-isolamento-optoacoplado",
    "description": "Dois canais de comutação independentes com saídas Normalmente Aberto (NA) e Normalmente Fechado (NF).",
    "priceCents": 1690,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 2 Canais com Isolamento Optoacoplado (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-rele-5v-de-2-canais-com-isolamento-optoacoplado-versao-com-bornes-de-conexao-rapida",
    "description": "Dois canais de comutação independentes com saídas Normalmente Aberto (NA) e Normalmente Fechado (NF). Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 2080,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 2 Canais com Isolamento Optoacoplado - Pacote com 2 Unidades",
    "slug": "modulo-rele-5v-de-2-canais-com-isolamento-optoacoplado-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Dois canais de comutação independentes com saídas Normalmente Aberto (NA) e Normalmente Fechado (NF).",
    "priceCents": 3127,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 4 Canais com Optoacoplador e LEDs de Status",
    "slug": "modulo-rele-5v-de-4-canais-com-optoacoplador-e-leds-de-status",
    "description": "Quatro relés para automação de iluminação residencial e controle de bombas de irrigação predial.",
    "priceCents": 2890,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 4 Canais com Optoacoplador e LEDs de Status (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-rele-5v-de-4-canais-com-optoacoplador-e-leds-de-status-versao-com-bornes-de-conexao-rapida",
    "description": "Quatro relés para automação de iluminação residencial e controle de bombas de irrigação predial. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3280,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 4 Canais com Optoacoplador e LEDs de Status - Pacote com 2 Unidades",
    "slug": "modulo-rele-5v-de-4-canais-com-optoacoplador-e-leds-de-status-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Quatro relés para automação de iluminação residencial e controle de bombas de irrigação predial.",
    "priceCents": 5347,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 8 Canais para Automação Residencial",
    "slug": "modulo-rele-5v-de-8-canais-para-automacao-residencial",
    "description": "Barramento completo de 8 saídas de potência com acionamento por nível lógico baixo (Low Level Trigger).",
    "priceCents": 4990,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 8 Canais para Automação Residencial (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-rele-5v-de-8-canais-para-automacao-residencial-versao-com-bornes-de-conexao-rapida",
    "description": "Barramento completo de 8 saídas de potência com acionamento por nível lógico baixo (Low Level Trigger). Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 5380,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 8 Canais para Automação Residencial - Pacote com 2 Unidades",
    "slug": "modulo-rele-5v-de-8-canais-para-automacao-residencial-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Barramento completo de 8 saídas de potência com acionamento por nível lógico baixo (Low Level Trigger).",
    "priceCents": 9232,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 16 Canais com Alimentação Externa 12V",
    "slug": "modulo-rele-5v-de-16-canais-com-alimentacao-externa-12v",
    "description": "Painel completo de chaveamento para quadros de comando elétrico com 16 canais optoacoplados.",
    "priceCents": 8990,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 16 Canais com Alimentação Externa 12V (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-rele-5v-de-16-canais-com-alimentacao-externa-12v-versao-com-bornes-de-conexao-rapida",
    "description": "Painel completo de chaveamento para quadros de comando elétrico com 16 canais optoacoplados. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 9380,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé 5V de 16 Canais com Alimentação Externa 12V - Pacote com 2 Unidades",
    "slug": "modulo-rele-5v-de-16-canais-com-alimentacao-externa-12v-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Painel completo de chaveamento para quadros de comando elétrico com 16 canais optoacoplados.",
    "priceCents": 16632,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé de Estado Sólido SSR-25DA 25A 250VAC Entrada 3-32VDC",
    "slug": "modulo-rele-de-estado-solido-ssr-25da-25a-250vac-entrada-3-32vdc",
    "description": "Comutação eletrônica silenciosa sem faíscas ou desgaste mecânico de contatos para cargas resistivas.",
    "priceCents": 3490,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé de Estado Sólido SSR-25DA 25A 250VAC Entrada 3-32VDC (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-rele-de-estado-solido-ssr-25da-25a-250vac-entrada-3-32vdc-versao-com-bornes-de-conexao-rapida",
    "description": "Comutação eletrônica silenciosa sem faíscas ou desgaste mecânico de contatos para cargas resistivas. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3880,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Relé de Estado Sólido SSR-25DA 25A 250VAC Entrada 3-32VDC - Pacote com 2 Unidades",
    "slug": "modulo-rele-de-estado-solido-ssr-25da-25a-250vac-entrada-3-32vdc-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Comutação eletrônica silenciosa sem faíscas ou desgaste mecânico de contatos para cargas resistivas.",
    "priceCents": 6457,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo MOSFET de Potência IRF520 0-24V PWM",
    "slug": "modulo-mosfet-de-potencia-irf520-0-24v-pwm",
    "description": "Chaveamento rápido por modulação PWM para dimerização de fitas LED e controle de velocidade de motores DC.",
    "priceCents": 890,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo MOSFET de Potência IRF520 0-24V PWM (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-mosfet-de-potencia-irf520-0-24v-pwm-versao-com-bornes-de-conexao-rapida",
    "description": "Chaveamento rápido por modulação PWM para dimerização de fitas LED e controle de velocidade de motores DC. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 1280,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo MOSFET de Potência IRF520 0-24V PWM - Pacote com 2 Unidades",
    "slug": "modulo-mosfet-de-potencia-irf520-0-24v-pwm-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Chaveamento rápido por modulação PWM para dimerização de fitas LED e controle de velocidade de motores DC.",
    "priceCents": 1647,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Válvula Solenoide de Água 12V 1/2 Polegada Normalmente Fechada",
    "slug": "modulo-valvula-solenoide-de-agua-12v-1-2-polegada-normalmente-fechada",
    "description": "Abertura instantânea do fluxo de água acionada por sinal de 12V para sistemas de irrigação automática.",
    "priceCents": 3290,
    "stock": 40,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Válvula Solenoide de Água 12V 1/2 Polegada Normalmente Fechada (Versão com Bornes de Conexão Rápida)",
    "slug": "modulo-valvula-solenoide-de-agua-12v-1-2-polegada-normalmente-fechada-versao-com-bornes-de-conexao-rapida",
    "description": "Abertura instantânea do fluxo de água acionada por sinal de 12V para sistemas de irrigação automática. Inclui conectores tipo borne sem solda para fiação segura.",
    "priceCents": 3680,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Válvula Solenoide de Água 12V 1/2 Polegada Normalmente Fechada - Pacote com 2 Unidades",
    "slug": "modulo-valvula-solenoide-de-agua-12v-1-2-polegada-normalmente-fechada-pacote-com-2-unidades",
    "description": "Par com 2 unidades idênticas com desconto no lote: Abertura instantânea do fluxo de água acionada por sinal de 12V para sistemas de irrigação automática.",
    "priceCents": 6087,
    "stock": 20,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Protoboard 400 Pontos com Adesivo Traseiro",
    "slug": "protoboard-400-pontos-com-adesivo-traseiro",
    "description": "Tamanho médio com 400 furos e 2 linhas de alimentação laterais para montagens compactas em bancada.",
    "priceCents": 1290,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Protoboard 400 Pontos com Adesivo Traseiro - Pacote Econômico 2x",
    "slug": "protoboard-400-pontos-com-adesivo-traseiro-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Tamanho médio com 400 furos e 2 linhas de alimentação laterais para montagens compactas em bancada.",
    "priceCents": 2387,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Mini Protoboard 170 Pontos Branca",
    "slug": "mini-protoboard-170-pontos-branca",
    "description": "Matriz miniatura com encaixe modular macho/fêmea nas bordas para expansão lateral contínua.",
    "priceCents": 690,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Mini Protoboard 170 Pontos Branca - Pacote Econômico 2x",
    "slug": "mini-protoboard-170-pontos-branca-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Matriz miniatura com encaixe modular macho/fêmea nas bordas para expansão lateral contínua.",
    "priceCents": 1277,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Mini Protoboard 170 Pontos Azul",
    "slug": "mini-protoboard-170-pontos-azul",
    "description": "Versão azul brilhante para identificação temática de subcircuitos de teste em laboratório.",
    "priceCents": 690,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Mini Protoboard 170 Pontos Azul - Pacote Econômico 2x",
    "slug": "mini-protoboard-170-pontos-azul-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Versão azul brilhante para identificação temática de subcircuitos de teste em laboratório.",
    "priceCents": 1277,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Mini Protoboard 170 Pontos Vermelha",
    "slug": "mini-protoboard-170-pontos-vermelha",
    "description": "Versão vermelha com furos padrão de 2.54mm e fita adesiva dupla face na base.",
    "priceCents": 690,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Mini Protoboard 170 Pontos Vermelha - Pacote Econômico 2x",
    "slug": "mini-protoboard-170-pontos-vermelha-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Versão vermelha com furos padrão de 2.54mm e fita adesiva dupla face na base.",
    "priceCents": 1277,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Protoboard Dupla 1660 Pontos com Placa de Alumínio e Bornes",
    "slug": "protoboard-dupla-1660-pontos-com-placa-de-aluminio-e-bornes",
    "description": "Bancada profissional de montagem com duas matrizes de 830 pontos e três bornes de alimentação bornes banana.",
    "priceCents": 6990,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Protoboard Dupla 1660 Pontos com Placa de Alumínio e Bornes - Pacote Econômico 2x",
    "slug": "protoboard-dupla-1660-pontos-com-placa-de-aluminio-e-bornes-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Bancada profissional de montagem com duas matrizes de 830 pontos e três bornes de alimentação bornes banana.",
    "priceCents": 12932,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Jumpers Rígidos em Formato de U Caixa com 140 Unidades",
    "slug": "kit-de-jumpers-rigidos-em-formato-de-u-caixa-com-140-unidades",
    "description": "Fios pré-moldados em cobre rígido em 14 comprimentos diferentes para montagens limpas e rentes à protoboard.",
    "priceCents": 2990,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Jumpers Rígidos em Formato de U Caixa com 140 Unidades - Pacote Econômico 2x",
    "slug": "kit-de-jumpers-rigidos-em-formato-de-u-caixa-com-140-unidades-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Fios pré-moldados em cobre rígido em 14 comprimentos diferentes para montagens limpas e rentes à protoboard.",
    "priceCents": 5532,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Macho 10cm Multicoloridos",
    "slug": "kit-com-40-jumpers-macho-macho-10cm-multicoloridos",
    "description": "Chicote destacável flexível com conectores macho nas duas extremidades para conexões curtas.",
    "priceCents": 890,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Macho 10cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-macho-macho-10cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Chicote destacável flexível com conectores macho nas duas extremidades para conexões curtas.",
    "priceCents": 1647,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Macho 20cm Multicoloridos",
    "slug": "kit-com-40-jumpers-macho-macho-20cm-multicoloridos",
    "description": "Comprimento padrão de 20cm com 10 cores variadas para código de cores padronizado em montagens.",
    "priceCents": 1190,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Macho 20cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-macho-macho-20cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Comprimento padrão de 20cm com 10 cores variadas para código de cores padronizado em montagens.",
    "priceCents": 2202,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Macho 30cm Multicoloridos",
    "slug": "kit-com-40-jumpers-macho-macho-30cm-multicoloridos",
    "description": "Fios longos de 30cm para ligar placas em bancada até sensores fixados em chassis de robôs.",
    "priceCents": 1490,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Macho 30cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-macho-macho-30cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Fios longos de 30cm para ligar placas em bancada até sensores fixados em chassis de robôs.",
    "priceCents": 2757,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Fêmea-Fêmea 10cm Multicoloridos",
    "slug": "kit-com-40-jumpers-femea-femea-10cm-multicoloridos",
    "description": "Conectores fêmea DuPont de 2.54mm nas duas pontas para interligação de módulos e displays.",
    "priceCents": 890,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Fêmea-Fêmea 10cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-femea-femea-10cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Conectores fêmea DuPont de 2.54mm nas duas pontas para interligação de módulos e displays.",
    "priceCents": 1647,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Fêmea-Fêmea 20cm Multicoloridos",
    "slug": "kit-com-40-jumpers-femea-femea-20cm-multicoloridos",
    "description": "Chicote plano destacável padrão 2.54mm fêmea-fêmea com 40 vias em 10 cores distintas.",
    "priceCents": 1190,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Fêmea-Fêmea 20cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-femea-femea-20cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Chicote plano destacável padrão 2.54mm fêmea-fêmea com 40 vias em 10 cores distintas.",
    "priceCents": 2202,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Fêmea-Fêmea 30cm Multicoloridos",
    "slug": "kit-com-40-jumpers-femea-femea-30cm-multicoloridos",
    "description": "Cabo de 30cm com terminais DuPont fêmea prensados com precisão e excelente condutividade.",
    "priceCents": 1490,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Fêmea-Fêmea 30cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-femea-femea-30cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Cabo de 30cm com terminais DuPont fêmea prensados com precisão e excelente condutividade.",
    "priceCents": 2757,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Fêmea 10cm Multicoloridos",
    "slug": "kit-com-40-jumpers-macho-femea-10cm-multicoloridos",
    "description": "Extensões curtas macho-fêmea para conectar sensores diretamente nos pinos do Arduino e ESP32.",
    "priceCents": 890,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Fêmea 10cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-macho-femea-10cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Extensões curtas macho-fêmea para conectar sensores diretamente nos pinos do Arduino e ESP32.",
    "priceCents": 1647,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Fêmea 30cm Multicoloridos",
    "slug": "kit-com-40-jumpers-macho-femea-30cm-multicoloridos",
    "description": "Jumpers compridos macho-fêmea para posicionamento de sensores em portas e janelas de maquetes.",
    "priceCents": 1490,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 40 Jumpers Macho-Fêmea 30cm Multicoloridos - Pacote Econômico 2x",
    "slug": "kit-com-40-jumpers-macho-femea-30cm-multicoloridos-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Jumpers compridos macho-fêmea para posicionamento de sensores em portas e janelas de maquetes.",
    "priceCents": 2757,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Barra de Pinos 1x40 Macho Reta Passo 2.54mm (Kit 5 Unidades)",
    "slug": "barra-de-pinos-1x40-macho-reta-passo-2-54mm-kit-5-unidades",
    "description": "Barras destacáveis niqueladas de 40 pinos para soldagem em placas de circuito impresso.",
    "priceCents": 790,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Barra de Pinos 1x40 Macho Reta Passo 2.54mm (Kit 5 Unidades) - Pacote Econômico 2x",
    "slug": "barra-de-pinos-1x40-macho-reta-passo-2-54mm-kit-5-unidades-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Barras destacáveis niqueladas de 40 pinos para soldagem em placas de circuito impresso.",
    "priceCents": 1462,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Barra de Pinos 1x40 Macho 90 Graus Passo 2.54mm (Kit 5 Unidades)",
    "slug": "barra-de-pinos-1x40-macho-90-graus-passo-2-54mm-kit-5-unidades",
    "description": "Pinos em ângulo reto de 90° para conexões horizontais em shields e gabinetes compactos.",
    "priceCents": 890,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Barra de Pinos 1x40 Macho 90 Graus Passo 2.54mm (Kit 5 Unidades) - Pacote Econômico 2x",
    "slug": "barra-de-pinos-1x40-macho-90-graus-passo-2-54mm-kit-5-unidades-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Pinos em ângulo reto de 90° para conexões horizontais em shields e gabinetes compactos.",
    "priceCents": 1647,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Barra de Pinos 1x40 Fêmea Reta Passo 2.54mm (Kit 5 Unidades)",
    "slug": "barra-de-pinos-1x40-femea-reta-passo-2-54mm-kit-5-unidades",
    "description": "Soquetes fêmea de passo padrão 2.54mm para recepção de módulos e jumpers em projetos finais.",
    "priceCents": 990,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Barra de Pinos 1x40 Fêmea Reta Passo 2.54mm (Kit 5 Unidades) - Pacote Econômico 2x",
    "slug": "barra-de-pinos-1x40-femea-reta-passo-2-54mm-kit-5-unidades-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Soquetes fêmea de passo padrão 2.54mm para recepção de módulos e jumpers em projetos finais.",
    "priceCents": 1832,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit 10 Conectores Borne KRE 2 Vias Passo 5.08mm com Parafuso",
    "slug": "kit-10-conectores-borne-kre-2-vias-passo-5-08mm-com-parafuso",
    "description": "Blocos de terminais para fixação firme de cabos de força e alimentação de até 14 AWG.",
    "priceCents": 1290,
    "stock": 60,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit 10 Conectores Borne KRE 2 Vias Passo 5.08mm com Parafuso - Pacote Econômico 2x",
    "slug": "kit-10-conectores-borne-kre-2-vias-passo-5-08mm-com-parafuso-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Blocos de terminais para fixação firme de cabos de força e alimentação de até 14 AWG.",
    "priceCents": 2387,
    "stock": 30,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit 10 Conectores Borne KRE 3 Vias Passo 5.08mm com Parafuso",
    "slug": "kit-10-conectores-borne-kre-3-vias-passo-5-08mm-com-parafuso",
    "description": "Bornes empilháveis para conexões de fase, neutro e terra ou barramentos de alimentação e sinal.",
    "priceCents": 1590,
    "stock": 60,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit 10 Conectores Borne KRE 3 Vias Passo 5.08mm com Parafuso - Pacote Econômico 2x",
    "slug": "kit-10-conectores-borne-kre-3-vias-passo-5-08mm-com-parafuso-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Bornes empilháveis para conexões de fase, neutro e terra ou barramentos de alimentação e sinal.",
    "priceCents": 2942,
    "stock": 30,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Placa de Circuito Impresso Universal Ilhada Fibra de Vidro 5x7cm",
    "slug": "placa-de-circuito-impresso-universal-ilhada-fibra-de-vidro-5x7cm",
    "description": "Placa dupla face estanhada com furos de 1mm metalizados e serigrafia de coordenadas alfanuméricas.",
    "priceCents": 690,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Placa de Circuito Impresso Universal Ilhada Fibra de Vidro 5x7cm - Pacote Econômico 2x",
    "slug": "placa-de-circuito-impresso-universal-ilhada-fibra-de-vidro-5x7cm-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Placa dupla face estanhada com furos de 1mm metalizados e serigrafia de coordenadas alfanuméricas.",
    "priceCents": 1277,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Placa de Circuito Impresso Universal Ilhada Fibra de Vidro 7x9cm",
    "slug": "placa-de-circuito-impresso-universal-ilhada-fibra-de-vidro-7x9cm",
    "description": "Placa ilhada robusta de fibra FR4 para montagem definitiva de circuitos após validação em protoboard.",
    "priceCents": 990,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Placa de Circuito Impresso Universal Ilhada Fibra de Vidro 7x9cm - Pacote Econômico 2x",
    "slug": "placa-de-circuito-impresso-universal-ilhada-fibra-de-vidro-7x9cm-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Placa ilhada robusta de fibra FR4 para montagem definitiva de circuitos após validação em protoboard.",
    "priceCents": 1832,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Placa de Circuito Impresso Universal Ilhada Fibra de Vidro 9x15cm",
    "slug": "placa-de-circuito-impresso-universal-ilhada-fibra-de-vidro-9x15cm",
    "description": "Área ampla de montagem para projetos complexos com múltiplos soquetes integrados e módulos.",
    "priceCents": 1890,
    "stock": 60,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Placa de Circuito Impresso Universal Ilhada Fibra de Vidro 9x15cm - Pacote Econômico 2x",
    "slug": "placa-de-circuito-impresso-universal-ilhada-fibra-de-vidro-9x15cm-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Área ampla de montagem para projetos complexos com múltiplos soquetes integrados e módulos.",
    "priceCents": 3497,
    "stock": 30,
    "imageUrl": "/images/protoboard.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 20 Botões Chave Push Button Táctil 6x6x5mm",
    "slug": "kit-com-20-botoes-chave-push-button-tactil-6x6x5mm",
    "description": "Chaves táteis miniatura de 4 terminais compatíveis diretamente com a matriz da protoboard MB-102.",
    "priceCents": 890,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 20 Botões Chave Push Button Táctil 6x6x5mm - Pacote Econômico 2x",
    "slug": "kit-com-20-botoes-chave-push-button-tactil-6x6x5mm-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Chaves táteis miniatura de 4 terminais compatíveis diretamente com a matriz da protoboard MB-102.",
    "priceCents": 1647,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 5 Chaves Gangorra KCD1 Liga/Desliga 12V 250V",
    "slug": "kit-com-5-chaves-gangorra-kcd1-liga-desliga-12v-250v",
    "description": "Interruptor bipolar tipo gangorra para painéis frontais e controle geral de liga/desliga de gabinetes.",
    "priceCents": 990,
    "stock": 60,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 5 Chaves Gangorra KCD1 Liga/Desliga 12V 250V - Pacote Econômico 2x",
    "slug": "kit-com-5-chaves-gangorra-kcd1-liga-desliga-12v-250v-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Interruptor bipolar tipo gangorra para painéis frontais e controle geral de liga/desliga de gabinetes.",
    "priceCents": 1832,
    "stock": 30,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Teclado Matricial 4x4 de Membrana com 16 Teclas",
    "slug": "teclado-matricial-4x4-de-membrana-com-16-teclas",
    "description": "Teclado flexível numérico de 16 botões com adesivo traseiro e conector fêmea de 8 vias.",
    "priceCents": 1290,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Teclado Matricial 4x4 de Membrana com 16 Teclas - Pacote Econômico 2x",
    "slug": "teclado-matricial-4x4-de-membrana-com-16-teclas-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Teclado flexível numérico de 16 botões com adesivo traseiro e conector fêmea de 8 vias.",
    "priceCents": 2387,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Módulo Encoder Rotativo KY-040 com Botão Push",
    "slug": "modulo-encoder-rotativo-ky-040-com-botao-push",
    "description": "Gera pulsos em quadratura para navegação em menus digitais e ajuste contínuo de parâmetros.",
    "priceCents": 1190,
    "stock": 60,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Módulo Encoder Rotativo KY-040 com Botão Push - Pacote Econômico 2x",
    "slug": "modulo-encoder-rotativo-ky-040-com-botao-push-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Gera pulsos em quadratura para navegação em menus digitais e ajuste contínuo de parâmetros.",
    "priceCents": 2202,
    "stock": 30,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Alicate de Corte Rente Diagonal Plato 170",
    "slug": "alicate-de-corte-rente-diagonal-plato-170",
    "description": "Alicate de alta precisão para corte rente de pernas de componentes eletrônicos e fios de cobre.",
    "priceCents": 1990,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Alicate de Corte Rente Diagonal Plato 170 - Pacote Econômico 2x",
    "slug": "alicate-de-corte-rente-diagonal-plato-170-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Alicate de alta precisão para corte rente de pernas de componentes eletrônicos e fios de cobre.",
    "priceCents": 3682,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 10 Cabos Garra Jacaré com Ponta Dupla 50cm",
    "slug": "kit-com-10-cabos-garra-jacare-com-ponta-dupla-50cm",
    "description": "Cabos com garras de jacaré isoladas para conexão rápida em fontes de bancada e multímetros.",
    "priceCents": 1690,
    "stock": 60,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit com 10 Cabos Garra Jacaré com Ponta Dupla 50cm - Pacote Econômico 2x",
    "slug": "kit-com-10-cabos-garra-jacare-com-ponta-dupla-50cm-pacote-economico-2x",
    "description": "Combo duplo econômico com 2 unidades: Cabos com garras de jacaré isoladas para conexão rápida em fontes de bancada e multímetros.",
    "priceCents": 3127,
    "stock": 30,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Módulo Regulador Step-Down Mini MP1584EN Ajustável até 3A",
    "slug": "modulo-regulador-step-down-mini-mp1584en-ajustavel-ate-3a",
    "description": "Ultracompacto com frequência de chaveamento de 1.5MHz e rendimento de conversão de até 96%.",
    "priceCents": 790,
    "stock": 50,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Regulador Step-Down Mini MP1584EN Ajustável até 3A - Kit com 3 Peças",
    "slug": "modulo-regulador-step-down-mini-mp1584en-ajustavel-ate-3a-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Ultracompacto com frequência de chaveamento de 1.5MHz e rendimento de conversão de até 96%.",
    "priceCents": 2133,
    "stock": 25,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Conversor Step-Up DC-DC MT3608 até 28V 2A",
    "slug": "modulo-conversor-step-up-dc-dc-mt3608-ate-28v-2a",
    "description": "Eleva tensões a partir de 2V (como bateria Li-Ion) para saídas reguláveis de 5V, 9V, 12V e até 28V.",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Conversor Step-Up DC-DC MT3608 até 28V 2A - Kit com 3 Peças",
    "slug": "modulo-conversor-step-up-dc-dc-mt3608-ate-28v-2a-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Eleva tensões a partir de 2V (como bateria Li-Ion) para saídas reguláveis de 5V, 9V, 12V e até 28V.",
    "priceCents": 2403,
    "stock": 25,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Step-Up e Step-Down Automático XL6009",
    "slug": "modulo-step-up-e-step-down-automatico-xl6009",
    "description": "Mantém a tensão de saída estabilizada independente se a entrada estiver mais alta ou mais baixa.",
    "priceCents": 1890,
    "stock": 50,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Step-Up e Step-Down Automático XL6009 - Kit com 3 Peças",
    "slug": "modulo-step-up-e-step-down-automatico-xl6009-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Mantém a tensão de saída estabilizada independente se a entrada estiver mais alta ou mais baixa.",
    "priceCents": 5103,
    "stock": 25,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Conversor Buck LM2596 com Voltímetro Digital Integrado",
    "slug": "modulo-conversor-buck-lm2596-com-voltimetro-digital-integrado",
    "description": "Display de 3 dígitos exibindo a tensão de entrada e saída alternável por botão frontal.",
    "priceCents": 2490,
    "stock": 50,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Conversor Buck LM2596 com Voltímetro Digital Integrado - Kit com 3 Peças",
    "slug": "modulo-conversor-buck-lm2596-com-voltimetro-digital-integrado-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Display de 3 dígitos exibindo a tensão de entrada e saída alternável por botão frontal.",
    "priceCents": 6723,
    "stock": 25,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Carregador de Bateria TP4056 USB Type-C com Proteção BMS",
    "slug": "modulo-carregador-de-bateria-tp4056-usb-type-c-com-protecao-bms",
    "description": "Controle de carga linear de 1A com corte automático em 4.2V e proteção contra subtensão em 2.5V.",
    "priceCents": 690,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Carregador de Bateria TP4056 USB Type-C com Proteção BMS - Kit com 3 Peças",
    "slug": "modulo-carregador-de-bateria-tp4056-usb-type-c-com-protecao-bms-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Controle de carga linear de 1A com corte automático em 4.2V e proteção contra subtensão em 2.5V.",
    "priceCents": 1863,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Carregador de Bateria TP4056 Micro-USB com Proteção BMS",
    "slug": "modulo-carregador-de-bateria-tp4056-micro-usb-com-protecao-bms",
    "description": "Versão clássica com porta Micro-USB para recarga segura de células de lítio 18650 e baterias LiPo.",
    "priceCents": 590,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Carregador de Bateria TP4056 Micro-USB com Proteção BMS - Kit com 3 Peças",
    "slug": "modulo-carregador-de-bateria-tp4056-micro-usb-com-protecao-bms-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Versão clássica com porta Micro-USB para recarga segura de células de lítio 18650 e baterias LiPo.",
    "priceCents": 1593,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Placa BMS 3S 20A Balanceador para Baterias de Lítio 18650 12.6V",
    "slug": "placa-bms-3s-20a-balanceador-para-baterias-de-litio-18650-12-6v",
    "description": "Gerenciamento e balanceamento ativo de carga de 3 células de lítio com corte por sobrecorrente.",
    "priceCents": 1690,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Placa BMS 3S 20A Balanceador para Baterias de Lítio 18650 12.6V - Kit com 3 Peças",
    "slug": "placa-bms-3s-20a-balanceador-para-baterias-de-litio-18650-12-6v-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Gerenciamento e balanceamento ativo de carga de 3 células de lítio com corte por sobrecorrente.",
    "priceCents": 4563,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Placa BMS 2S 10A para Baterias de Lítio 7.4V / 8.4V",
    "slug": "placa-bms-2s-10a-para-baterias-de-litio-7-4v-8-4v",
    "description": "Proteção contra curto-circuito, sobretensão e descarga profunda para baterias de duas células.",
    "priceCents": 1290,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Placa BMS 2S 10A para Baterias de Lítio 7.4V / 8.4V - Kit com 3 Peças",
    "slug": "placa-bms-2s-10a-para-baterias-de-litio-7-4v-8-4v-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Proteção contra curto-circuito, sobretensão e descarga profunda para baterias de duas células.",
    "priceCents": 3483,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Suporte para 1 Bateria 18650 com Fios de Saída",
    "slug": "suporte-para-1-bateria-18650-com-fios-de-saida",
    "description": "Berço plástico com molas de pressão banhadas a níquel para fixação de célula cilíndrica 18650.",
    "priceCents": 490,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Suporte para 1 Bateria 18650 com Fios de Saída - Kit com 3 Peças",
    "slug": "suporte-para-1-bateria-18650-com-fios-de-saida-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Berço plástico com molas de pressão banhadas a níquel para fixação de célula cilíndrica 18650.",
    "priceCents": 1323,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Suporte para 2 Baterias 18650 em Série com Saída 7.4V",
    "slug": "suporte-para-2-baterias-18650-em-serie-com-saida-7-4v",
    "description": "Compartimento duplo para alimentação autônoma de robôs e circuitos móveis de 7.4V a 8.4V.",
    "priceCents": 690,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Suporte para 2 Baterias 18650 em Série com Saída 7.4V - Kit com 3 Peças",
    "slug": "suporte-para-2-baterias-18650-em-serie-com-saida-7-4v-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Compartimento duplo para alimentação autônoma de robôs e circuitos móveis de 7.4V a 8.4V.",
    "priceCents": 1863,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Suporte para 4 Baterias 18650 em Série com Saída 14.8V",
    "slug": "suporte-para-4-baterias-18650-em-serie-com-saida-14-8v",
    "description": "Berço para quatro células com rabicho para criação de baterias portáteis de alta densidade energética.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Suporte para 4 Baterias 18650 em Série com Saída 14.8V - Kit com 3 Peças",
    "slug": "suporte-para-4-baterias-18650-em-serie-com-saida-14-8v-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Berço para quatro células com rabicho para criação de baterias portáteis de alta densidade energética.",
    "priceCents": 2673,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte Chaveada 12V 5A 60W Bivolt Tipo Colmeia",
    "slug": "fonte-chaveada-12v-5a-60w-bivolt-tipo-colmeia",
    "description": "Alimentação industrial em carcaça de alumínio perfurada com ajuste fino de tensão em trimpot.",
    "priceCents": 4990,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte Chaveada 12V 5A 60W Bivolt Tipo Colmeia - Kit com 3 Peças",
    "slug": "fonte-chaveada-12v-5a-60w-bivolt-tipo-colmeia-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Alimentação industrial em carcaça de alumínio perfurada com ajuste fino de tensão em trimpot.",
    "priceCents": 13473,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte Chaveada 5V 10A 50W Tipo Colmeia",
    "slug": "fonte-chaveada-5v-10a-50w-tipo-colmeia",
    "description": "Alta corrente contínua para alimentação de matrizes de fitas de LED WS2812B e placas microcontroladas.",
    "priceCents": 5490,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte Chaveada 5V 10A 50W Tipo Colmeia - Kit com 3 Peças",
    "slug": "fonte-chaveada-5v-10a-50w-tipo-colmeia-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Alta corrente contínua para alimentação de matrizes de fitas de LED WS2812B e placas microcontroladas.",
    "priceCents": 14823,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte de Alimentação DC 9V 1A Plug P4 para Arduino Uno e Mega",
    "slug": "fonte-de-alimentacao-dc-9v-1a-plug-p4-para-arduino-uno-e-mega",
    "description": "Adaptador de tomada padrão brasileiro NBR 14136 com saída estabilizada de 9VDC e pino central positivo.",
    "priceCents": 1890,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte de Alimentação DC 9V 1A Plug P4 para Arduino Uno e Mega - Kit com 3 Peças",
    "slug": "fonte-de-alimentacao-dc-9v-1a-plug-p4-para-arduino-uno-e-mega-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Adaptador de tomada padrão brasileiro NBR 14136 com saída estabilizada de 9VDC e pino central positivo.",
    "priceCents": 5103,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte de Alimentação DC 12V 2A Plug P4 Bivolt Automática",
    "slug": "fonte-de-alimentacao-dc-12v-2a-plug-p4-bivolt-automatica",
    "description": "Fonte compacta de parede de 24W para acionamento de fitas LED, motores e câmeras de segurança.",
    "priceCents": 2390,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Fonte de Alimentação DC 12V 2A Plug P4 Bivolt Automática - Kit com 3 Peças",
    "slug": "fonte-de-alimentacao-dc-12v-2a-plug-p4-bivolt-automatica-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Fonte compacta de parede de 24W para acionamento de fitas LED, motores e câmeras de segurança.",
    "priceCents": 6453,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Cabo Adaptador USB 5V para Plug P4 9V com Step-Up Embutido",
    "slug": "cabo-adaptador-usb-5v-para-plug-p4-9v-com-step-up-embutido",
    "description": "Permite alimentar seu Arduino Uno ou roteador diretamente da porta USB do computador ou Power Bank.",
    "priceCents": 1590,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Cabo Adaptador USB 5V para Plug P4 9V com Step-Up Embutido - Kit com 3 Peças",
    "slug": "cabo-adaptador-usb-5v-para-plug-p4-9v-com-step-up-embutido-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Permite alimentar seu Arduino Uno ou roteador diretamente da porta USB do computador ou Power Bank.",
    "priceCents": 4293,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Cabo Adaptador USB 5V para Plug P4 12V com Step-Up Embutido",
    "slug": "cabo-adaptador-usb-5v-para-plug-p4-12v-com-step-up-embutido",
    "description": "Circuito elevador integrado no conector USB gerando 12VDC até 800mA a partir de qualquer porta USB 5V.",
    "priceCents": 1690,
    "stock": 50,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Cabo Adaptador USB 5V para Plug P4 12V com Step-Up Embutido - Kit com 3 Peças",
    "slug": "cabo-adaptador-usb-5v-para-plug-p4-12v-com-step-up-embutido-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Circuito elevador integrado no conector USB gerando 12VDC até 800mA a partir de qualquer porta USB 5V.",
    "priceCents": 4563,
    "stock": 25,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit 10 Peças Regulador de Tensão Linear AMS1117 3.3V SOT-223",
    "slug": "kit-10-pecas-regulador-de-tensao-linear-ams1117-3-3v-sot-223",
    "description": "Regulador LDO de baixa queda de tensão com saída fixa de 3.3V até 1A para projetos SMD e protótipos.",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit 10 Peças Regulador de Tensão Linear AMS1117 3.3V SOT-223 - Kit com 3 Peças",
    "slug": "kit-10-pecas-regulador-de-tensao-linear-ams1117-3-3v-sot-223-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Regulador LDO de baixa queda de tensão com saída fixa de 3.3V até 1A para projetos SMD e protótipos.",
    "priceCents": 2403,
    "stock": 25,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit 10 Peças Regulador de Tensão Linear LM7805 5V 1.5A TO-220",
    "slug": "kit-10-pecas-regulador-de-tensao-linear-lm7805-5v-1-5a-to-220",
    "description": "Regulador linear clássico robusto em encapsulamento TO-220 com proteção térmica e contra sobrecarga.",
    "priceCents": 1190,
    "stock": 50,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit 10 Peças Regulador de Tensão Linear LM7805 5V 1.5A TO-220 - Kit com 3 Peças",
    "slug": "kit-10-pecas-regulador-de-tensao-linear-lm7805-5v-1-5a-to-220-kit-com-3-pecas",
    "description": "Conjunto triplo de módulos originais: Regulador linear clássico robusto em encapsulamento TO-220 com proteção térmica e contra sobrecarga.",
    "priceCents": 3213,
    "stock": 25,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Módulo Transceptor RF NRF24L01+ 2.4GHz com Antena PCB",
    "slug": "modulo-transceptor-rf-nrf24l01-2-4ghz-com-antena-pcb",
    "description": "Comunicação sem fio de baixa potência com taxa de dados configurável de até 2Mbps via barramento SPI.",
    "priceCents": 1190,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Transceptor RF NRF24L01+ 2.4GHz com Antena PCB - Par com 2 Peças",
    "slug": "modulo-transceptor-rf-nrf24l01-2-4ghz-com-antena-pcb-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Comunicação sem fio de baixa potência com taxa de dados configurável de até 2Mbps via barramento SPI.",
    "priceCents": 2237,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Transceptor NRF24L01+ PA LNA com Antena SMA Externa de Longo Alcance",
    "slug": "modulo-transceptor-nrf24l01-pa-lna-com-antena-sma-externa-de-longo-alcance",
    "description": "Amplificador de potência e pré-amplificador de baixo ruído para comunicação sem fio até 1100 metros.",
    "priceCents": 2990,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Transceptor NRF24L01+ PA LNA com Antena SMA Externa de Longo Alcance - Par com 2 Peças",
    "slug": "modulo-transceptor-nrf24l01-pa-lna-com-antena-sma-externa-de-longo-alcance-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Amplificador de potência e pré-amplificador de baixo ruído para comunicação sem fio até 1100 metros.",
    "priceCents": 5621,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Adaptador de Soquete com Regulador 3.3V para NRF24L01+",
    "slug": "modulo-adaptador-de-soquete-com-regulador-3-3v-para-nrf24l01",
    "description": "Alimente o módulo NRF24L01 com segurança em 5V através do regulador AMS1117 com capacitor de desacoplamento.",
    "priceCents": 690,
    "stock": 45,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Adaptador de Soquete com Regulador 3.3V para NRF24L01+ - Par com 2 Peças",
    "slug": "modulo-adaptador-de-soquete-com-regulador-3-3v-para-nrf24l01-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Alimente o módulo NRF24L01 com segurança em 5V através do regulador AMS1117 com capacitor de desacoplamento.",
    "priceCents": 1297,
    "stock": 20,
    "imageUrl": "/images/fonte-mb102.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo LoRa SX1276 915MHz com Antena Helicoidal para Longa Distância",
    "slug": "modulo-lora-sx1276-915mhz-com-antena-helicoidal-para-longa-distancia",
    "description": "Modulação chirp de espectro espalhado para comunicação IoT em distâncias de vários quilômetros sem plano celular.",
    "priceCents": 5490,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo LoRa SX1276 915MHz com Antena Helicoidal para Longa Distância - Par com 2 Peças",
    "slug": "modulo-lora-sx1276-915mhz-com-antena-helicoidal-para-longa-distancia-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Modulação chirp de espectro espalhado para comunicação IoT em distâncias de vários quilômetros sem plano celular.",
    "priceCents": 10321,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo LoRa SX1278 433MHz com Antena de Mola",
    "slug": "modulo-lora-sx1278-433mhz-com-antena-de-mola",
    "description": "Frequência de 433MHz de alta penetração em áreas rurais e urbanas com sensibilidade de recepção de até -148dBm.",
    "priceCents": 4990,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo LoRa SX1278 433MHz com Antena de Mola - Par com 2 Peças",
    "slug": "modulo-lora-sx1278-433mhz-com-antena-de-mola-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Frequência de 433MHz de alta penetração em áreas rurais e urbanas com sensibilidade de recepção de até -148dBm.",
    "priceCents": 9381,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo GPS NEO-6M com Antena Cerâmica e Bateria EEPROM",
    "slug": "modulo-gps-neo-6m-com-antena-ceramica-e-bateria-eeprom",
    "description": "Receptor de navegação por satélite com saída serial NMEA a 9600 bps e atualização de 5Hz.",
    "priceCents": 4490,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo GPS NEO-6M com Antena Cerâmica e Bateria EEPROM - Par com 2 Peças",
    "slug": "modulo-gps-neo-6m-com-antena-ceramica-e-bateria-eeprom-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Receptor de navegação por satélite com saída serial NMEA a 9600 bps e atualização de 5Hz.",
    "priceCents": 8441,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo GPS NEO-7M com Bússola Integrada e Antena Ativa",
    "slug": "modulo-gps-neo-7m-com-bussola-integrada-e-antena-ativa",
    "description": "Compatibilidade com constelações GPS, GLONASS e QZSS com alta imunidade a interferências RF.",
    "priceCents": 6990,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo GPS NEO-7M com Bússola Integrada e Antena Ativa - Par com 2 Peças",
    "slug": "modulo-gps-neo-7m-com-bussola-integrada-e-antena-ativa-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Compatibilidade com constelações GPS, GLONASS e QZSS com alta imunidade a interferências RF.",
    "priceCents": 13141,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Bluetooth HC-05 com Comunicação Serial UART Master / Slave",
    "slug": "modulo-bluetooth-hc-05-com-comunicacao-serial-uart-master-slave",
    "description": "Suporta modos mestre e escravo com configuração por comandos AT e pareamento sem fio com PCs e celulares.",
    "priceCents": 3490,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Bluetooth HC-05 com Comunicação Serial UART Master / Slave - Par com 2 Peças",
    "slug": "modulo-bluetooth-hc-05-com-comunicacao-serial-uart-master-slave-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Suporta modos mestre e escravo com configuração por comandos AT e pareamento sem fio com PCs e celulares.",
    "priceCents": 6561,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Bluetooth HC-06 Escravo UART para Arduino",
    "slug": "modulo-bluetooth-hc-06-escravo-uart-para-arduino",
    "description": "Comunicação transparente porta serial sem fio para recepção de comandos de aplicativos Android.",
    "priceCents": 2990,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Bluetooth HC-06 Escravo UART para Arduino - Par com 2 Peças",
    "slug": "modulo-bluetooth-hc-06-escravo-uart-para-arduino-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Comunicação transparente porta serial sem fio para recepção de comandos de aplicativos Android.",
    "priceCents": 5621,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Bluetooth 4.0 BLE HM-10 Low Energy para iOS e Android",
    "slug": "modulo-bluetooth-4-0-ble-hm-10-low-energy-para-ios-e-android",
    "description": "Consumo ultrabaixo de energia compatível nativamente com iPhone (iOS) e dispositivos Android modernos.",
    "priceCents": 3890,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Bluetooth 4.0 BLE HM-10 Low Energy para iOS e Android - Par com 2 Peças",
    "slug": "modulo-bluetooth-4-0-ble-hm-10-low-energy-para-ios-e-android-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Consumo ultrabaixo de energia compatível nativamente com iPhone (iOS) e dispositivos Android modernos.",
    "priceCents": 7313,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor USB Serial FTDI FT232RL com Jumper 3.3V / 5V",
    "slug": "modulo-conversor-usb-serial-ftdi-ft232rl-com-jumper-3-3v-5v",
    "description": "Gravação de bootloader e código em Arduino Pro Mini, ESP32 e STM32 com pinos DTR para autoreset.",
    "priceCents": 2190,
    "stock": 45,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor USB Serial FTDI FT232RL com Jumper 3.3V / 5V - Par com 2 Peças",
    "slug": "modulo-conversor-usb-serial-ftdi-ft232rl-com-jumper-3-3v-5v-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Gravação de bootloader e código em Arduino Pro Mini, ESP32 e STM32 com pinos DTR para autoreset.",
    "priceCents": 4117,
    "stock": 20,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor USB Serial CP2102 com Cabo DuPont",
    "slug": "modulo-conversor-usb-serial-cp2102-com-cabo-dupont",
    "description": "Chip Silicon Labs de alta estabilidade e taxa de transmissão contínua de até 1Mbps.",
    "priceCents": 1890,
    "stock": 45,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor USB Serial CP2102 com Cabo DuPont - Par com 2 Peças",
    "slug": "modulo-conversor-usb-serial-cp2102-com-cabo-dupont-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Chip Silicon Labs de alta estabilidade e taxa de transmissão contínua de até 1Mbps.",
    "priceCents": 3553,
    "stock": 20,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor USB Serial CH340G com Pinos de Controle",
    "slug": "modulo-conversor-usb-serial-ch340g-com-pinos-de-controle",
    "description": "Solução econômica e confiável com drivers compatíveis com Windows, Linux e macOS.",
    "priceCents": 1290,
    "stock": 45,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor USB Serial CH340G com Pinos de Controle - Par com 2 Peças",
    "slug": "modulo-conversor-usb-serial-ch340g-com-pinos-de-controle-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Solução econômica e confiável com drivers compatíveis com Windows, Linux e macOS.",
    "priceCents": 2425,
    "stock": 20,
    "imageUrl": "/images/stm32.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Leitor RFID RC522 13.56MHz com Cartão e Tag Chaveiro",
    "slug": "modulo-leitor-rfid-rc522-13-56mhz-com-cartao-e-tag-chaveiro",
    "description": "Leitura e gravação de etiquetas Mifare Classic 1K para controle de acesso físico e catracas.",
    "priceCents": 1590,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Leitor RFID RC522 13.56MHz com Cartão e Tag Chaveiro - Par com 2 Peças",
    "slug": "modulo-leitor-rfid-rc522-13-56mhz-com-cartao-e-tag-chaveiro-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Leitura e gravação de etiquetas Mifare Classic 1K para controle de acesso físico e catracas.",
    "priceCents": 2989,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo NFC PN532 RFID Leitor e Gravador com Antena PCB",
    "slug": "modulo-nfc-pn532-rfid-leitor-e-gravador-com-antena-pcb",
    "description": "Suporte a protocolos NFC I2C, SPI e HSU (High Speed UART) para leitura de celulares e cartões bancários.",
    "priceCents": 4690,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo NFC PN532 RFID Leitor e Gravador com Antena PCB - Par com 2 Peças",
    "slug": "modulo-nfc-pn532-rfid-leitor-e-gravador-com-antena-pcb-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Suporte a protocolos NFC I2C, SPI e HSU (High Speed UART) para leitura de celulares e cartões bancários.",
    "priceCents": 8817,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Ethernet W5500 SPI de Alta Velocidade para Arduino",
    "slug": "modulo-ethernet-w5500-spi-de-alta-velocidade-para-arduino",
    "description": "Pilha TCP/IP embutida em hardware com 8 sockets independentes e barramento SPI de até 80MHz.",
    "priceCents": 4290,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Ethernet W5500 SPI de Alta Velocidade para Arduino - Par com 2 Peças",
    "slug": "modulo-ethernet-w5500-spi-de-alta-velocidade-para-arduino-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Pilha TCP/IP embutida em hardware com 8 sockets independentes e barramento SPI de até 80MHz.",
    "priceCents": 8065,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Ethernet ENC28J60 SPI Rede Local RJ45",
    "slug": "modulo-ethernet-enc28j60-spi-rede-local-rj45",
    "description": "Controlador Ethernet IEEE 802.3 com conector RJ45 e transformador magnético integrado.",
    "priceCents": 2990,
    "stock": 45,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Ethernet ENC28J60 SPI Rede Local RJ45 - Par com 2 Peças",
    "slug": "modulo-ethernet-enc28j60-spi-rede-local-rj45-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Controlador Ethernet IEEE 802.3 com conector RJ45 e transformador magnético integrado.",
    "priceCents": 5621,
    "stock": 20,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Transceptor CAN Bus MCP2515 com TJA1050 SPI",
    "slug": "modulo-transceptor-can-bus-mcp2515-com-tja1050-spi",
    "description": "Comunicação veicular OBD-II e automação industrial com protocolo CAN V2.0B a 1 Mb/s.",
    "priceCents": 1690,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Transceptor CAN Bus MCP2515 com TJA1050 SPI - Par com 2 Peças",
    "slug": "modulo-transceptor-can-bus-mcp2515-com-tja1050-spi-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Comunicação veicular OBD-II e automação industrial com protocolo CAN V2.0B a 1 Mb/s.",
    "priceCents": 3177,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor RS485 MAX485 para Arduino",
    "slug": "modulo-conversor-rs485-max485-para-arduino",
    "description": "Barramento diferencial de longa distância (até 1200 metros) imune a ruídos elétricos com protocolo Modbus RTU.",
    "priceCents": 790,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Conversor RS485 MAX485 para Arduino - Par com 2 Peças",
    "slug": "modulo-conversor-rs485-max485-para-arduino-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Barramento diferencial de longa distância (até 1200 metros) imune a ruídos elétricos com protocolo Modbus RTU.",
    "priceCents": 1485,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Player de Áudio MP3 DFPlayer Mini com Slot MicroSD",
    "slug": "modulo-player-de-audio-mp3-dfplayer-mini-com-slot-microsd",
    "description": "Decodificador de hardware de áudio MP3 e WAV com saída direta para alto-falante de 3W e controle serial.",
    "priceCents": 1890,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Player de Áudio MP3 DFPlayer Mini com Slot MicroSD - Par com 2 Peças",
    "slug": "modulo-player-de-audio-mp3-dfplayer-mini-com-slot-microsd-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Decodificador de hardware de áudio MP3 e WAV com saída direta para alto-falante de 3W e controle serial.",
    "priceCents": 3553,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Relógio de Tempo Real RTC DS3231 com Bateria CR2032 e Memória AT24C32",
    "slug": "modulo-relogio-de-tempo-real-rtc-ds3231-com-bateria-cr2032-e-memoria-at24c32",
    "description": "Oscilador a cristal compensado por temperatura (TCXO) com precisão de segundos por ano.",
    "priceCents": 1990,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Relógio de Tempo Real RTC DS3231 com Bateria CR2032 e Memória AT24C32 - Par com 2 Peças",
    "slug": "modulo-relogio-de-tempo-real-rtc-ds3231-com-bateria-cr2032-e-memoria-at24c32-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Oscilador a cristal compensado por temperatura (TCXO) com precisão de segundos por ano.",
    "priceCents": 3741,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Relógio de Tempo Real RTC DS1307 I2C",
    "slug": "modulo-relogio-de-tempo-real-rtc-ds1307-i2c",
    "description": "Contagem de segundos, minutos, horas, dia da semana, data, mês e ano até o ano 2100 com memória NVRAM.",
    "priceCents": 1290,
    "stock": 45,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Módulo Relógio de Tempo Real RTC DS1307 I2C - Par com 2 Peças",
    "slug": "modulo-relogio-de-tempo-real-rtc-ds1307-i2c-par-com-2-pecas",
    "description": "Conjunto par para teste ponto a ponto de comunicação: Contagem de segundos, minutos, horas, dia da semana, data, mês e ano até o ano 2100 com memória NVRAM.",
    "priceCents": 2425,
    "stock": 20,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "Kit de Resistores 1/4W 1% Película Metálica com 600 Peças 30 Valores",
    "slug": "kit-de-resistores-1-4w-1-pelicula-metalica-com-600-pecas-30-valores",
    "description": "30 valores mais comuns de 10 ohms a 1M ohm com tolerância de 1% e baixo coeficiente térmico.",
    "priceCents": 2990,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Resistores 1/4W 1% Película Metálica com 600 Peças 30 Valores - Pacote com 2 Unidades",
    "slug": "kit-de-resistores-1-4w-1-pelicula-metalica-com-600-pecas-30-valores-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: 30 valores mais comuns de 10 ohms a 1M ohm com tolerância de 1% e baixo coeficiente térmico.",
    "priceCents": 5532,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Capacitores Cerâmicos 50V com 300 Peças 30 Valores",
    "slug": "kit-de-capacitores-ceramicos-50v-com-300-pecas-30-valores",
    "description": "Faixa de 2pF a 100nF (104) para filtros de alta frequência, desacoplamento e estabilização.",
    "priceCents": 2490,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Capacitores Cerâmicos 50V com 300 Peças 30 Valores - Pacote com 2 Unidades",
    "slug": "kit-de-capacitores-ceramicos-50v-com-300-pecas-30-valores-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Faixa de 2pF a 100nF (104) para filtros de alta frequência, desacoplamento e estabilização.",
    "priceCents": 4607,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Capacitores Eletrolíticos de Alumínio com 120 Peças 12 Valores",
    "slug": "kit-de-capacitores-eletroliticos-de-aluminio-com-120-pecas-12-valores",
    "description": "Valores de 1uF a 470uF com tensões nominais de 16V a 50V em caixa organizadora plástica.",
    "priceCents": 2890,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de Capacitores Eletrolíticos de Alumínio com 120 Peças 12 Valores - Pacote com 2 Unidades",
    "slug": "kit-de-capacitores-eletroliticos-de-aluminio-com-120-pecas-12-valores-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Valores de 1uF a 470uF com tensões nominais de 16V a 50V em caixa organizadora plástica.",
    "priceCents": 5347,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Kit de LEDs Difusos 5mm com 100 Peças 5 Cores",
    "slug": "kit-de-leds-difusos-5mm-com-100-pecas-5-cores",
    "description": "20 unidades de cada cor: Vermelho, Verde, Azul, Amarelo e Branco com lente difusa fosca.",
    "priceCents": 1890,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit de LEDs Difusos 5mm com 100 Peças 5 Cores - Pacote com 2 Unidades",
    "slug": "kit-de-leds-difusos-5mm-com-100-pecas-5-cores-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: 20 unidades de cada cor: Vermelho, Verde, Azul, Amarelo e Branco com lente difusa fosca.",
    "priceCents": 3497,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit de LEDs de Alto Brilho 5mm Transparente com 100 Peças",
    "slug": "kit-de-leds-de-alto-brilho-5mm-transparente-com-100-pecas",
    "description": "Alta intensidade luminosa em lente cristalina para lanternas, sinalizadores e projetos visuais.",
    "priceCents": 2290,
    "stock": 50,
    "imageUrl": "/images/displays-atuadores",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit de LEDs de Alto Brilho 5mm Transparente com 100 Peças - Pacote com 2 Unidades",
    "slug": "kit-de-leds-de-alto-brilho-5mm-transparente-com-100-pecas-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Alta intensidade luminosa em lente cristalina para lanternas, sinalizadores e projetos visuais.",
    "priceCents": 4237,
    "stock": 25,
    "imageUrl": "/images/displays-atuadores",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit com 50 Peças Diodo Retificador 1N4007 1000V 1A",
    "slug": "kit-com-50-pecas-diodo-retificador-1n4007-1000v-1a",
    "description": "Proteção contra inversão de polaridade em entradas de alimentação e circuitos retificadores AC/DC.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit com 50 Peças Diodo Retificador 1N4007 1000V 1A - Pacote com 2 Unidades",
    "slug": "kit-com-50-pecas-diodo-retificador-1n4007-1000v-1a-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Proteção contra inversão de polaridade em entradas de alimentação e circuitos retificadores AC/DC.",
    "priceCents": 1832,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit com 20 Peças Diodo Schottky 1N5819 40V 1A Baixa Queda",
    "slug": "kit-com-20-pecas-diodo-schottky-1n5819-40v-1a-baixa-queda",
    "description": "Diodo de chaveamento ultrarrápido com queda direta de apenas 0.3V para fontes chaveadas eficientes.",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit com 20 Peças Diodo Schottky 1N5819 40V 1A Baixa Queda - Pacote com 2 Unidades",
    "slug": "kit-com-20-pecas-diodo-schottky-1n5819-40v-1a-baixa-queda-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Diodo de chaveamento ultrarrápido com queda direta de apenas 0.3V para fontes chaveadas eficientes.",
    "priceCents": 1647,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit com 20 Peças Transistor Bipolar NPN 2N2222A em Invólucro TO-92",
    "slug": "kit-com-20-pecas-transistor-bipolar-npn-2n2222a-em-involucro-to-92",
    "description": "Transistor de chaveamento de uso geral até 800mA para acionamento de relés, campainhas e buzzers.",
    "priceCents": 790,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit com 20 Peças Transistor Bipolar NPN 2N2222A em Invólucro TO-92 - Pacote com 2 Unidades",
    "slug": "kit-com-20-pecas-transistor-bipolar-npn-2n2222a-em-involucro-to-92-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Transistor de chaveamento de uso geral até 800mA para acionamento de relés, campainhas e buzzers.",
    "priceCents": 1462,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit com 20 Peças Transistor Bipolar NPN BC547",
    "slug": "kit-com-20-pecas-transistor-bipolar-npn-bc547",
    "description": "Transistor clássico de áudio e sinais de baixa potência com ganho de corrente elevado.",
    "priceCents": 690,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit com 20 Peças Transistor Bipolar NPN BC547 - Pacote com 2 Unidades",
    "slug": "kit-com-20-pecas-transistor-bipolar-npn-bc547-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Transistor clássico de áudio e sinais de baixa potência com ganho de corrente elevado.",
    "priceCents": 1277,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Kit com 5 Peças Circuito Integrado Temporizador NE555 DIP-8",
    "slug": "kit-com-5-pecas-circuito-integrado-temporizador-ne555-dip-8",
    "description": "Circuito oscilador astável e monoestável para geração de pulsos de precisão e temporizadores analógicos.",
    "priceCents": 790,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Kit com 5 Peças Circuito Integrado Temporizador NE555 DIP-8 - Pacote com 2 Unidades",
    "slug": "kit-com-5-pecas-circuito-integrado-temporizador-ne555-dip-8-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Circuito oscilador astável e monoestável para geração de pulsos de precisão e temporizadores analógicos.",
    "priceCents": 1462,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Kit com 5 Peças Amplificador Operacional Duplo LM358 DIP-8",
    "slug": "kit-com-5-pecas-amplificador-operacional-duplo-lm358-dip-8",
    "description": "Dois amplificadores operacionais internos operando com fonte simples de 3V a 32V para condicionamento de sinais.",
    "priceCents": 890,
    "stock": 50,
    "imageUrl": "/images/lm358.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Kit com 5 Peças Amplificador Operacional Duplo LM358 DIP-8 - Pacote com 2 Unidades",
    "slug": "kit-com-5-pecas-amplificador-operacional-duplo-lm358-dip-8-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Dois amplificadores operacionais internos operando com fonte simples de 3V a 32V para condicionamento de sinais.",
    "priceCents": 1647,
    "stock": 25,
    "imageUrl": "/images/lm358.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Buzzer Ativo 5V Contínuo com Oscilador Interno (Kit 5 Peças)",
    "slug": "buzzer-ativo-5v-continuo-com-oscilador-interno-kit-5-pecas",
    "description": "Emite bipe sonoro constante ao receber nível lógico alto sem necessidade de código PWM.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Buzzer Ativo 5V Contínuo com Oscilador Interno (Kit 5 Peças) - Pacote com 2 Unidades",
    "slug": "buzzer-ativo-5v-continuo-com-oscilador-interno-kit-5-pecas-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Emite bipe sonoro constante ao receber nível lógico alto sem necessidade de código PWM.",
    "priceCents": 1832,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Buzzer Passivo 5V para Sons e Melodias Polifônicas (Kit 5 Peças)",
    "slug": "buzzer-passivo-5v-para-sons-e-melodias-polifonicas-kit-5-pecas",
    "description": "Transdutor piezoelétrico comandado por frequência para execução de músicas e toques customizados.",
    "priceCents": 1090,
    "stock": 50,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Buzzer Passivo 5V para Sons e Melodias Polifônicas (Kit 5 Peças) - Pacote com 2 Unidades",
    "slug": "buzzer-passivo-5v-para-sons-e-melodias-polifonicas-kit-5-pecas-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Transdutor piezoelétrico comandado por frequência para execução de músicas e toques customizados.",
    "priceCents": 2017,
    "stock": 25,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Tubo Termo Retrátil Isolante Termoencolhível Kit com 164 Peças",
    "slug": "tubo-termo-retratil-isolante-termoencolhivel-kit-com-164-pecas",
    "description": "Tubos de poliolefina que encolhem pela metade com calor para acabamento profissional de emendas de fios.",
    "priceCents": 1990,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Tubo Termo Retrátil Isolante Termoencolhível Kit com 164 Peças - Pacote com 2 Unidades",
    "slug": "tubo-termo-retratil-isolante-termoencolhivel-kit-com-164-pecas-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Tubos de poliolefina que encolhem pela metade com calor para acabamento profissional de emendas de fios.",
    "priceCents": 3682,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Ferro de Solda 60W com Controle de Temperatura Ajustável 200°C a 450°C",
    "slug": "ferro-de-solda-60w-com-controle-de-temperatura-ajustavel-200-c-a-450-c",
    "description": "Resistência de cerâmica de aquecimento ultrarrápido com controle analógico de temperatura na empunhadura.",
    "priceCents": 5990,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Ferro de Solda 60W com Controle de Temperatura Ajustável 200°C a 450°C - Pacote com 2 Unidades",
    "slug": "ferro-de-solda-60w-com-controle-de-temperatura-ajustavel-200-c-a-450-c-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Resistência de cerâmica de aquecimento ultrarrápido com controle analógico de temperatura na empunhadura.",
    "priceCents": 11082,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Rolo de Fio de Solda Estanho Tubo 63x37 com Resina 0.8mm 50g",
    "slug": "rolo-de-fio-de-solda-estanho-tubo-63x37-com-resina-0-8mm-50g",
    "description": "Liga eutética clássica com fluxo interno ativado para soldas brilhantes e sem solda fria.",
    "priceCents": 2990,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Rolo de Fio de Solda Estanho Tubo 63x37 com Resina 0.8mm 50g - Pacote com 2 Unidades",
    "slug": "rolo-de-fio-de-solda-estanho-tubo-63x37-com-resina-0-8mm-50g-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Liga eutética clássica com fluxo interno ativado para soldas brilhantes e sem solda fria.",
    "priceCents": 5532,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Sugador de Solda de Alumínio com Trava e Bico de Teflon",
    "slug": "sugador-de-solda-de-aluminio-com-trava-e-bico-de-teflon",
    "description": "Mola de aço de alta pressão para remoção limpa de estanho em retrabalho de componentes em placas.",
    "priceCents": 1690,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Sugador de Solda de Alumínio com Trava e Bico de Teflon - Pacote com 2 Unidades",
    "slug": "sugador-de-solda-de-aluminio-com-trava-e-bico-de-teflon-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Mola de aço de alta pressão para remoção limpa de estanho em retrabalho de componentes em placas.",
    "priceCents": 3127,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Malha Dessoldadora de Cobre Trançado 2.0mm com 1.5 Metro",
    "slug": "malha-dessoldadora-de-cobre-trancado-2-0mm-com-1-5-metro",
    "description": "Fita de absorção capilar de solda para limpeza minuciosa de pontes de estanho em chips SMD.",
    "priceCents": 990,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Malha Dessoldadora de Cobre Trançado 2.0mm com 1.5 Metro - Pacote com 2 Unidades",
    "slug": "malha-dessoldadora-de-cobre-trancado-2-0mm-com-1-5-metro-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Fita de absorção capilar de solda para limpeza minuciosa de pontes de estanho em chips SMD.",
    "priceCents": 1832,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Fita Isolante de Alta Performance 19mm x 20 Metros",
    "slug": "fita-isolante-de-alta-performance-19mm-x-20-metros",
    "description": "Resistente a chamas e isolamento elétrico de até 750V para bancadas de testes e fiações de máquinas.",
    "priceCents": 790,
    "stock": 50,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Fita Isolante de Alta Performance 19mm x 20 Metros - Pacote com 2 Unidades",
    "slug": "fita-isolante-de-alta-performance-19mm-x-20-metros-pacote-com-2-unidades",
    "description": "Combo com 2 unidades: Resistente a chamas e isolamento elétrico de até 750V para bancadas de testes e fiações de máquinas.",
    "priceCents": 1462,
    "stock": 25,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Arduino Shield CNC V3 Mod. Rev-1 (5V)",
    "slug": "arduino-shield-cnc-v3-mod-rev-1-5v",
    "description": "Shield para controle de até 4 eixos com suporte a drivers A4988/DRV8825 e firmware GRBL. Versão técnica de revisão 1 com tensão nominal de operação 5V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 2320,
    "stock": 27,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  },
  {
    "name": "Módulo Sensor Fotoelétrico Mod. Rev-1 (5V)",
    "slug": "modulo-sensor-fotoeletrico-mod-rev-1-5v",
    "description": "Sensor óptico de barreira com feixe modulado de alta imunidade a luz ambiente. Versão técnica de revisão 1 com tensão nominal de operação 5V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 1470,
    "stock": 27,
    "imageUrl": "/images/mpu6050.svg",
    "categorySlug": "sensores"
  },
  {
    "name": "Conversor DC-DC Industrial Step-Down Mod. Rev-1 (5V)",
    "slug": "conversor-dc-dc-industrial-step-down-mod-rev-1-5v",
    "description": "Entrada de 9V a 36V com saída estabilizada de baixo ripple para sistemas embarcados. Versão técnica de revisão 1 com tensão nominal de operação 5V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 2270,
    "stock": 27,
    "imageUrl": "/images/lm2596.svg",
    "categorySlug": "fontes-reguladores"
  },
  {
    "name": "Cabo de Dados Blindado com Filtro Ferrite Mod. Rev-1 (5V)",
    "slug": "cabo-de-dados-blindado-com-filtro-ferrite-mod-rev-1-5v",
    "description": "Blindagem de malha trançada dupla e núcleo de ferrite anti-ruído para comunicação de dados sem perdas. Versão técnica de revisão 1 com tensão nominal de operação 5V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 1570,
    "stock": 27,
    "imageUrl": "/images/jumpers.svg",
    "categorySlug": "prototipagem-conexoes"
  },
  {
    "name": "Antena Externa Omnidirecional com Conector SMA Mod. Rev-1 (5V)",
    "slug": "antena-externa-omnidirecional-com-conector-sma-mod-rev-1-5v",
    "description": "Ganho de sinal de 5dBi para extensão de alcance em módulos Wi-Fi, LoRa e ZigBee. Versão técnica de revisão 1 com tensão nominal de operação 5V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 1970,
    "stock": 27,
    "imageUrl": "/images/pico-w.svg",
    "categorySlug": "comunicacao-redes"
  },
  {
    "name": "ESP32 Custom Industrial Mod. Rev-2 (12V)",
    "slug": "esp32-custom-industrial-mod-rev-2-12v",
    "description": "Placa microcontrolada reforçada com isolamento galvânico e porta RS485 para chão de fábrica. Versão técnica de revisão 2 com tensão nominal de operação 12V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 6140,
    "stock": 34,
    "imageUrl": "/images/esp32.svg",
    "categorySlug": "microcontroladores"
  },
  {
    "name": "Arduino Shield CNC V3 Mod. Rev-2 (12V)",
    "slug": "arduino-shield-cnc-v3-mod-rev-2-12v",
    "description": "Shield para controle de até 4 eixos com suporte a drivers A4988/DRV8825 e firmware GRBL. Versão técnica de revisão 2 com tensão nominal de operação 12V. Certificação de teste elétrico individual de fábrica.",
    "priceCents": 2440,
    "stock": 34,
    "imageUrl": "/images/rele.svg",
    "categorySlug": "displays-atuadores"
  }
];

async function main() {
  const adminEmail = "admin@embarcadosgugu.com.br";
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const adminPasswordHash = await bcrypt.hash("admin123", 10);
    await prisma.user.create({
      data: {
        name: "Gerente Gugu",
        email: adminEmail,
        passwordHash: adminPasswordHash,
        phone: "(49) 99876-5432",
        role: Role.ADMIN,
        status: UserStatus.APPROVED,
      },
    });
  }

  const customerEmail = "cliente@exemplo.com.br";
  const existingCustomer = await prisma.user.findUnique({
    where: { email: customerEmail },
  });

  if (!existingCustomer) {
    const customerPasswordHash = await bcrypt.hash("cliente123", 10);
    await prisma.user.create({
      data: {
        name: "Desenvolvedor Maker",
        email: customerEmail,
        passwordHash: customerPasswordHash,
        phone: "(49) 98888-1122",
        role: Role.CUSTOMER,
        status: UserStatus.APPROVED,
      },
    });
  }

  const categoriesMap = new Map<string, string>();

  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: { name: cat.name, slug: cat.slug, description: cat.description },
    });
    categoriesMap.set(cat.slug, created.id);
  }

  try {
    await initProductsIndex();
  } catch (err) {
    console.warn("Elasticsearch index initialization warning", err);
  }

  const indexedDocs: any[] = [];

  for (const item of productsData) {
    const categoryId = categoriesMap.get(item.categorySlug)!;

    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        priceCents: item.priceCents,
        stock: item.stock,
        imageUrl: item.imageUrl,
        categoryId,
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        priceCents: item.priceCents,
        stock: item.stock,
        imageUrl: item.imageUrl,
        categoryId,
      },
      include: {
        category: true,
      },
    });

    indexedDocs.push({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      priceCents: product.priceCents,
      stock: product.stock,
      imageUrl: product.imageUrl,
      categoryId: product.categoryId,
      categoryName: product.category.name,
      categorySlug: product.category.slug,
    });
  }

  const batchSize = 100;
  for (let i = 0; i < indexedDocs.length; i += batchSize) {
    const batch = indexedDocs.slice(i, i + batchSize);
    try {
      await bulkIndexProducts(batch);
    } catch (err) {
      console.warn("Failed to bulk index batch to Elasticsearch", err);
    }
  }

  console.log("Seeding completed successfully with " + indexedDocs.length + " products.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
