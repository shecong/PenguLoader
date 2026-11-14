#include "pengu.h"
#include "v8_wrapper.h"

static V8Value *v8_open_devtools(V8Value *const *args, int argc)
{
    auto context = cef_v8context_get_current_context();
    auto frame = context->get_frame(context);

    // IPC to browser process.
    auto msg = cef_process_message_create(&u"@open-devtools"_s);
    frame->send_process_message(frame, PID_BROWSER, msg);

    return nullptr;
}

static V8Value *v8_open_plugins_folder(V8Value *const *args, int argc)
{   
    bool found = true;
    path dir = config::plugins_dir();

    if (argc > 0)
    {
        CefScopedStr path = args[0]->asString();
        dir /= path.to_path();

        if (!file::is_dir(dir))
            found = false;
    }

    shell::open_folder(dir);
    return V8Value::boolean(found);
}

static V8Value *v8_reload_client(V8Value *const *args, int argc)
{
    auto context = cef_v8context_get_current_context();
    auto frame = context->get_frame(context);

    // IPC to browser process.
    auto msg = cef_process_message_create(&u"@reload-client"_s);
    frame->send_process_message(frame, PID_BROWSER, msg);

    return nullptr;
}

static V8Value *v8_open_qq_group(V8Value *const *args, int argc)
{
    shell::open_url("https://qm.qq.com/q/aEqu25dAJ4");
    return nullptr;
}

static V8Value* v8_set_window_vibrancy(V8Value *const *args, int argc)
{
    auto context = cef_v8context_get_current_context();

    if (argc > 0)
    {
        auto msg = cef_process_message_create(&u"@set-window-vibrancy"_s);
        auto margs = msg->get_argument_list(msg);

        if (args[0]->isNull())
            margs->set_null(margs, 0);
        else
            margs->set_double(margs, 0, args[0]->asDouble());

        if (argc >= 2)
            margs->set_double(margs, 1, args[1]->asDouble());

        auto frame = context->get_frame(context);
        frame->send_process_message(frame, PID_BROWSER, msg);
    }

    return nullptr;
}

static V8Value *v8_set_window_theme(V8Value *const *args, int argc)
{
    auto context = cef_v8context_get_current_context();

    if (argc > 0)
    {
        auto msg = cef_process_message_create(&u"@set-window-theme"_s);
        auto margs = msg->get_argument_list(msg);
        margs->set_bool(margs, 0, args[0]->asBool());

        auto frame = context->get_frame(context);
        frame->send_process_message(frame, PID_BROWSER, msg);
    }

    return nullptr;
}

// A fixed, bounded bridge for sc assistant. No caller-controlled filesystem paths.
static V8Value *v8_read_assistant_config(V8Value *const *args, int argc)
{
    cef_string_t json{};
    auto source = config::plugins_dir() / "lol-game-assistant-visuals" / "settings.json";
    std::error_code ec;
    auto size = std::filesystem::file_size(source, ec);
    if (!ec && size <= 65536) {
        void *buffer = nullptr; size_t length = 0;
        if (file::read_file(source, &buffer, &length)) {
            cef_string_from_utf8((char *)buffer, length, &json);
            free(buffer);
        }
    }
    auto result = V8Value::string(&json);
    cef_string_clear(&json);
    return result;
}

static V8Value *v8_write_assistant_status(V8Value *const *args, int argc)
{
    bool ok = false;
    if (argc > 0 && args[0]->isString()) {
        CefScopedStr json = args[0]->asString();
        if (json.length > 0 && json.length <= 16384) {
            auto dir = config::plugins_dir() / "lol-game-assistant-visuals";
            auto target = dir / "runtime.json";
            auto temp = dir / "runtime.json.tmp";
            if (!file::is_symlink(dir) && !file::is_symlink(target) && !file::is_symlink(temp)) {
                cef_string_utf8_t utf8{};
                cef_string_to_utf8(json.str, json.length, &utf8);
                ok = file::write_file(temp, utf8.str, utf8.length);
                cef_string_utf8_clear(&utf8);
                if (ok) {
#if OS_WIN
                    ok = MoveFileExW(temp.c_str(), target.c_str(), MOVEFILE_REPLACE_EXISTING) != 0;
#else
                    std::error_code ec;
                    std::filesystem::rename(temp, target, ec);
                    ok = !ec;
#endif
                }
            }
        }
    }
    return V8Value::boolean(ok);
}

V8HandlerFunctionEntry v8_HelperEntries[]
{
    { "ReadAssistantVisualConfig", v8_read_assistant_config },
    { "WriteAssistantVisualStatus", v8_write_assistant_status },
    { "OpenDevTools", v8_open_devtools },
    { "OpenPluginsFolder", v8_open_plugins_folder },
    { "ReloadClient", v8_reload_client },
    { "OpenQQGroup", v8_open_qq_group },
    { "SetWindowVibrancy", v8_set_window_vibrancy },
    { "SetWindowTheme", v8_set_window_theme },
    { nullptr },
};
