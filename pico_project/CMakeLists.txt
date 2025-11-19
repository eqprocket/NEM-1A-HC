cmake_minimum_required(VERSION 3.13)

# initialize pico_sdk from installed location
# (note this can come from environment var PICO_SDK_PATH or passed in on the command line)
include(pico_sdk_import.cmake)

project(pico_squarewave C CXX ASM)
set(CMAKE_C_STANDARD 11)
set(CMAKE_CXX_STANDARD 17)

pico_sdk_init()

add_executable(squarewave
        main.c
        )

# generate squarewave.pio.h from squarewave.pio
pico_generate_pio_header(squarewave ${CMAKE_CURRENT_LIST_DIR}/squarewave.pio)

# pull in necessary pico_stdlib libraries
target_link_libraries(squarewave pico_stdlib hardware_pio hardware_clocks hardware_pll)

# enable usb output, disable uart output
pico_enable_stdio_usb(squarewave 1)
pico_enable_stdio_uart(squarewave 0)

# create map/bin/hex file etc.
pico_add_extra_outputs(squarewave)
