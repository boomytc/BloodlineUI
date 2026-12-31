#import "AppDelegate.h"
#import "BloodViewController.h"

static NSURL *bloodlineSnapshotURL(void) {
    NSDictionary<NSString *, NSString *> *env = NSProcessInfo.processInfo.environment;
    NSString *explicitPath = env[@"BLOODLINE_SNAPSHOT_PATH"];
    if (explicitPath.length > 0) {
        return [NSURL fileURLWithPath:explicitPath];
    }

    NSArray<NSString *> *keys = @[
        @"BLOODLINE_SCENE",
        @"BLOODLINE_STYLE",
        @"BLOODLINE_DARK",
        @"BLOODLINE_LANG",
        @"BLOODLINE_HC",
        @"BLOODLINE_RTL",
        @"BLOODLINE_REDUCED_MOTION",
        @"BLOODLINE_DENSITY",
        @"BLOODLINE_IME",
    ];
    NSMutableString *payload = [NSMutableString string];
    for (NSString *key in keys) {
        NSString *val = env[key];
        if (val.length > 0) {
            [payload appendFormat:@"%@=%@\n", key, val];
        }
    }

    if (payload.length > 0) {
        NSURL *tmpDir = [NSURL fileURLWithPath:NSTemporaryDirectory() isDirectory:YES];
        NSURL *launchURL = [tmpDir URLByAppendingPathComponent:@"bloodline_launch_config.snap"];
        NSData *data = [payload dataUsingEncoding:NSUTF8StringEncoding];
        [data writeToURL:launchURL atomically:YES];
        return launchURL;
    }

    NSArray<NSURL *> *docs = [NSFileManager.defaultManager URLsForDirectory:NSDocumentDirectory
                                                                  inDomains:NSUserDomainMask];
    NSURL *dir = docs.firstObject ?: [NSURL fileURLWithPath:NSTemporaryDirectory() isDirectory:YES];
    return [dir URLByAppendingPathComponent:@"bloodline_studio_mobile.snap"];
}

@implementation BloodlineAppDelegate

- (BOOL)application:(UIApplication *)application
    didFinishLaunchingWithOptions:(NSDictionary<UIApplicationLaunchOptionsKey, id> *)launchOptions {
    (void)application;
    (void)launchOptions;
    return YES;
}

- (UISceneConfiguration *)application:(UIApplication *)application
    configurationForConnectingSceneSession:(UISceneSession *)connectingSceneSession
                                   options:(UISceneConnectionOptions *)options {
    (void)application;
    (void)options;
    UISceneConfiguration *config = [[UISceneConfiguration alloc] initWithName:@"Default Configuration"
                                                                 sessionRole:connectingSceneSession.role];
    config.delegateClass = BloodlineSceneDelegate.class;
    return config;
}

@end

@implementation BloodlineSceneDelegate

- (void)scene:(UIScene *)scene
    willConnectToSession:(UISceneSession *)session
                 options:(UISceneConnectionOptions *)connectionOptions {
    (void)session;
    (void)connectionOptions;
    if (![scene isKindOfClass:UIWindowScene.class]) return;
    UIWindowScene *windowScene = (UIWindowScene *)scene;

    self.window = [[UIWindow alloc] initWithWindowScene:windowScene];
    self.window.backgroundColor = UIColor.systemBackgroundColor;

    NSURL *snapshotURL = bloodlineSnapshotURL();
    BloodViewController *root = [[BloodViewController alloc] initWithSnapshotURL:snapshotURL];
    self.window.rootViewController = root;
    [self.window makeKeyAndVisible];
}

@end
