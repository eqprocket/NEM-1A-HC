#include <stdio.h>
#include "pico/stdlib.h"
#include "hardware/clocks.h"
#include "hardware/pio.h"
#include "hardware/pll.h"

#include "squarewave.pio.h"

// Helper function to initialize the PIO program
void squarewave_program_init(PIO pio, uint sm, uint offset, uint pin) {
   pio_sm_config c = squarewave_program_get_default_config(offset);
   sm_config_set_set_pins(&c, pin, 1);
   pio_gpio_init(pio, pin);
   pio_sm_set_consecutive_pindirs(pio, sm, pin, 1, true);
   pio_sm_init(pio, sm, offset, &c);
   pio_sm_set_enabled(pio, sm, true);
}

int main() {
    stdio_init_all();

    // ============================================
    // OVERCLOCK PARA 250 MHz
    // ============================================
    // PLL SYS = 250 MHz
    pll_init(pll_sys, 1, 1500 * MHZ, 6, 2);
    // CLK_SYS = PLL / 6 = 250 MHz
    clock_configure(clk_sys,
                    CLOCKS_CLK_SYS_CTRL_SRC_VALUE_CLKSRC_PLL_SYS,
                    CLOCKS_CLK_SYS_CTRL_AUXSRC_VALUE_CLKSRC_PLL_SYS,
                    250 * MHZ,
                    250 * MHZ);

    sleep_ms(200);

    // ============================================
    // INICIALIZA PIO E PROGRAMA
    // ============================================
    PIO pio = pio0;
    uint offset = pio_add_program(pio, &squarewave_program);
    uint sm = pio_claim_unused_sm(pio, true);

    squarewave_program_init(pio, sm, offset, 21); // Pino 21

    while (true) {
        tight_loop_contents();
    }
}
