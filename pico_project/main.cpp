#include <stdio.h>
#include "pico/stdlib.h"
#include "hardware/adc.h"
#include "hardware/pwm.h"
#include "hardware/clocks.h"
#include "pico/time.h"

int main() {
// 1) Seta sysclock para 400 MHz (400000 kHz)
// nota: pode falhar em algumas placas sem cooling
set_sys_clock_khz(400000, true);
stdio_init_all();
printf("Set sysclock: %lu MHz\n", (unsigned long)(clock_get_hz(clk_sys)/1000000));

// Parâmetros (espelham seu script)
const uint32_t carrier_freq = 7005500; // 7_005_500 Hz (7.0055 MHz)
const uint32_t sample_rate = 99000; // 99 kHz
const uint32_t period_us = 1000000 / sample_rate;

// ADC init: GPIO26 -> ADC0
adc_init();
adc_gpio_init(26);
adc_select_input(0);

// RF pins (0..15)
const uint8_t rf_pins[] = {
0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
};
const int n_pins = sizeof(rf_pins)/sizeof(rf_pins[0]);

// PWM init for each pin: compute wrap for carrier frequency
uint32_t sys_clk = clock_get_hz(clk_sys);
// choose clkdiv = 1.0 for max resolution
float clkdiv = 1.0f;
uint32_t wrap = (uint32_t)( (float)sys_clk / ((float)carrier_freq * clkdiv) ) - 1;
if (wrap < 2) wrap = 2; // safety

// Setup all PWM slices
for (int i=0;i<n_pins;i++) {
uint gpio = rf_pins[i];
gpio_set_function(gpio, GPIO_FUNC_PWM);
uint slice_num = pwm_gpio_to_slice_num(gpio);
pwm_set_wrap(slice_num, wrap);
pwm_set_clkdiv(slice_num, clkdiv);
pwm_set_enabled(slice_num, true);
// set initial center duty
uint32_t center = (wrap+1)/2;
pwm_set_gpio_level(gpio, center);
}

// Variables for filtering
int32_t avg = 32768;
const int GAIN = 1; // seu GAIN original
const int OFFSET = 32768;

printf("TX AM native - carrier %u Hz wrap %u sysclk %lu\n", (unsigned)carrier_freq, (unsigned)wrap, (unsigned long)sys_clk);

// Timing
absolute_time_t next = make_timeout_time_us(period_us);

while (true) {
// wait until next sample time
sleep_until(next);
next = delayed_by_us(next, period_us);

// read ADC (0..65535)
uint16_t raw = adc_read();

// fast DC remove: avg = (avg*60 + raw) >> 6 (approx)
avg = ( (int64_t)avg * 60 + raw ) >> 6;
int32_t audio_ac = (int32_t)raw - avg;

// compute duty in PWM counts around center
// pwm_set_gpio_level expects 0..(wrap)
// We'll map OFFSET (32768) -> center level
int32_t center_level = (wrap + 1) / 2;
// Map audio_ac (-32768..+32767) to +/- delta on level
// scale = (wrap/2) * (audio_ac / 32768) * gain
int32_t delta = ( (int64_t)audio_ac * center_level * GAIN ) / 32768;

int32_t level = center_level + delta;
if (level < 1) level = 1;
if (level > (int32_t)wrap) level = wrap;

// update all gpio levels quickly
for (int i=0;i<n_pins;i++) {
pwm_set_gpio_level(rf_pins[i], (uint16_t)level);
}
}

return 0;
}