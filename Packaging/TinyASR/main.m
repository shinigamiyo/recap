#include "../Speech/AudioInput.h"
#include "tinyasr.h"
#include "tinylid.h"

// Convert the recognizer's absolute word times to the same segment-relative
// pieces used by the app for jump-to-word and speaker assignment.
static BOOL drain(tinyasr_file *file, NSMutableArray *lines, double seconds) {
    const char *json;
    while ((json = tinyasr_file_next(file))) {
        NSData *bytes = [NSData dataWithBytes:json length:strlen(json)];
        NSArray *words = [NSJSONSerialization JSONObjectWithData:bytes options:0 error:NULL];
        if (![words isKindOfClass:NSArray.class]) return NO;
        NSMutableString *text = [NSMutableString string];
        NSMutableArray *pieces = [NSMutableArray array];
        double start = 0, end = 0, previous = 0;
        for (NSDictionary *word in words) {
            NSString *token = [word[@"text"] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
            if (!token.length) continue;
            double at = [word[@"start"] doubleValue], until = [word[@"end"] doubleValue];
            if (!isfinite(at) || !isfinite(until)) return NO;
            at = MIN(MAX(at, previous), MAX(0, seconds - 0.01));
            until = MIN(MAX(until, at + 0.01), seconds);
            if (!pieces.count) start = at;
            previous = at;
            end = MAX(end, until);
            NSString *part = (text.length && ![word[@"join"] boolValue]) ? [@" " stringByAppendingString:token] : token;
            [text appendString:part];
            [pieces addObject:@{@"text":part, @"at":@(at - start), @"duration":@(until - at)}];
        }
        if (text.length) [lines addObject:@{@"text":text, @"start":@(start), @"end":@(end), @"pieces":pieces}];
    }
    return YES;
}

static int recognize(tinyasr_models *model, TinylidModel *lid, const char *language,
                     const float *pcm, int n, NSMutableArray *lines) {
    if (power(pcm, n) < 1e-8) return 0;
    char detected[32] = {0};
    if (lid) {
        int result = tinylid_detect(lid, pcm, n, "ru,en,uk", detected, sizeof detected, NULL);
        if (result == 0) return 0; // No speech after voice activity detection.
        if (result != 1) return 5;
        language = detected;
    }
    char err[512];
    tinyasr_file *file = tinyasr_file_new(model, language, 4, err, sizeof err);
    if (!file) return 5;
    BOOL ok = YES;
    const double seconds = n / (double)rate;
    for (int i = 0; i < n && ok; i += rate) {
        tinyasr_file_push(file, pcm + i, MIN(rate, n - i));
        ok = drain(file, lines, seconds);
    }
    if (ok) {
        tinyasr_file_finish(file);
        ok = drain(file, lines, seconds);
    }
    tinyasr_file_free(file);
    return ok ? 0 : 6;
}

static TinylidModel *loadDetector(const char *lidPath, const char *vadPath) {
    NSData *weights = [NSData dataWithContentsOfFile:[NSString stringWithUTF8String:lidPath]];
    NSData *vad = [NSData dataWithContentsOfFile:[NSString stringWithUTF8String:vadPath]];
    if (!weights || !vad) return NULL;
    TinylidModel *lid = tinylid_load(weights.bytes, weights.length);
    if (!lid) return NULL;
    if (tinylid_set_vad(lid, vad.bytes, vad.length) != 0) {
        tinylid_free(lid);
        return NULL;
    }
    tinylid_set_threads(lid, 2);
    return lid;
}

// argv: speech model, VAD, language detector, language ("" for auto), 1...4 files.
// As in ShiniSpeech, one empty file means validate without opening any audio.
static int run(tinyasr_models *model, TinylidModel *lid, int argc, const char *argv[]) {
    const char *language = argv[4];
    if (!*language && !lid) return 3;
    if (!*argv[5]) {
        char err[512];
        const char *codes[] = {"ru", "en", "uk"};
        for (int i = 0; i < (lid ? 3 : 1); ++i) {
            tinyasr_file *file = tinyasr_file_new(model, lid ? codes[i] : language, 4, err, sizeof err);
            if (!file) return 3;
            tinyasr_file_free(file);
        }
        return 0;
    }
    NSMutableData *buffer = [NSMutableData dataWithLength:maximum * sizeof(float)];
    float *pcm = buffer.mutableBytes;
    NSMutableArray *batch = [NSMutableArray array];
    for (int i = 5; i < argc; ++i) {
        @autoreleasepool {
            int n = readAudio([NSString stringWithUTF8String:argv[i]], pcm);
            if (n <= 0) return 4;
            NSMutableArray *lines = [NSMutableArray array];
            int status = recognize(model, lid, language, pcm, n, lines);
            if (status) return status;
            [batch addObject:lines];
        }
    }
    NSData *json = [NSJSONSerialization dataWithJSONObject:(argc == 6 ? batch.firstObject : batch) options:0 error:NULL];
    return json && fwrite(json.bytes, 1, json.length, stdout) == json.length ? 0 : 7;
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc < 6 || argc > 9 || tinyasr_version() != 10) return 2;
        char err[512];
        tinyasr_models *model = tinyasr_load_file(argv[1], argv[2], err, sizeof err);
        if (!model) return 3;
        tinyasr_set_threads(model, 2);
        TinylidModel *lid = *argv[4] ? NULL : loadDetector(argv[3], argv[2]);
        int status = run(model, lid, argc, argv);
        if (lid) tinylid_free(lid);
        tinyasr_free(model);
        return status;
    }
}
