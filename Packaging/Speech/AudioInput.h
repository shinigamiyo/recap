#pragma once
#import <Foundation/Foundation.h>
#import <AudioToolbox/AudioToolbox.h>

enum { rate = 16000, maximum = 130 * rate };

// Short live clips and longer imports share the same decoder.
static int readAudio(NSString *path, float *pcm) {
    ExtAudioFileRef file = NULL;
    NSURL *url = [NSURL fileURLWithPath:path];
    if (ExtAudioFileOpenURL((__bridge CFURLRef)url, &file)) return -1;
    AudioStreamBasicDescription fmt = {
        .mSampleRate = rate, .mFormatID = kAudioFormatLinearPCM,
        .mFormatFlags = kAudioFormatFlagsNativeFloatPacked, .mFramesPerPacket = 1,
        .mBytesPerFrame = 4, .mBytesPerPacket = 4, .mChannelsPerFrame = 1, .mBitsPerChannel = 32
    };
    int total = 0;
    if (ExtAudioFileSetProperty(file, kExtAudioFileProperty_ClientDataFormat, sizeof(fmt), &fmt)) {
        total = -1;
    } else {
        while (total < maximum) {
            UInt32 count = MIN(8192, maximum - total);
            AudioBufferList list = { 1, { {1, count * 4, pcm + total} } };
            if (ExtAudioFileRead(file, &count, &list)) { total = -1; break; }
            if (!count) break;
            total += count;
        }
    }
    ExtAudioFileDispose(file);
    return total == maximum ? -1 : total;
}

static double power(const float *pcm, int n) {
    double sum = 0;
    for (int i = 0; i < n; ++i) sum += pcm[i] * pcm[i];
    return sum / n;
}
