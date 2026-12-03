# The web page calls these methods by their names.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class com.englishquest.app.AndroidBridge { *; }
