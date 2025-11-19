cmake_minimum_required(VERSION 3.13)
include(pico_sdk_import.cmake)

project(am_tx_native)
pico_sdk_init()

add_executable(am_tx_native main.cpp)

# link the pico stdlib and hardware libs
target_link_libraries(am_tx_native pico_stdlib hardware_pwm hardware_adc hardware_clocks)

pico_add_extra_outputs(am_tx_native)
