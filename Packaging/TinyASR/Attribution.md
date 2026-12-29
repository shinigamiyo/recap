# Built-in TinyASR

Studio uses the [TinyASR library](https://github.com/dkaraush/tinyasr/tree/c2e03f26442ab2e4b9e14c3919a85eede2f86d84) and [Telegram Messenger models](https://huggingface.co/TelegramMessenger/TinyASR) under Apache 2.0. The English, Russian and Ukrainian pack and TinyLID weights are from that Git revision. They are unpacked without changing the model parameters. See TinyASR-LICENSE.

The project's primary training dataset is [YODAS v3](https://huggingface.co/datasets/espnet/yodas3) from ESPnet ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). The dataset card gives per-source attribution.

[Silero VAD](https://github.com/snakers4/silero-vad/tree/446da2ad95fc90d67a3b12e12ea3f5410b9b3ec4) is distributed under the MIT license. The voice detector is the version bundled by TinyASR. See Silero-LICENSE.

The helper links the Rust standard library. See [Rust licensing](https://www.rust-lang.org/policies/licenses).
